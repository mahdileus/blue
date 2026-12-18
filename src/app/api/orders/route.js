import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { notifyOrderStatusChanged } from "../../../../services/notification.events";
import { getOrderItemPricing, toNumber } from "@/utils/productPricing";



import CartModel from "@/models/Cart";
import OrderModel from "@/models/Order";
import AddressModel from "@/models/Address";
import ProductModel from "@/models/Product";
import { authUser } from "@/utils/auth-server";

function getProductId(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.trim();
  }

  if (value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }

  if (typeof value === "object" && value._id) {
    return value._id.toString();
  }

  if (typeof value?.toString === "function") {
    const str = value.toString();
    return str === "[object Object]" ? "" : str;
  }

  return "";
}

function normalizeVariantId(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.trim();
  }

  if (value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }

  if (typeof value === "object" && value._id) {
    return value._id.toString();
  }

  if (typeof value?.toString === "function") {
    const str = value.toString();
    return str === "[object Object]" ? "" : str;
  }

  return "";
}



async function supportsTransactions() {
  try {
    const admin = mongoose.connection.db.admin();
    const result = await admin.command({ hello: 1 });
    return Boolean(result.setName || result.msg === "isdbgrid");
  } catch (error) {
    console.error("supportsTransactions check failed:", error);
    return false;
  }
}

function getSessionOptions(session) {
  return session ? { session } : {};
}
function normalizeShippingMethod(value) {
  const shippingMethod =
    value && typeof value === "object" && !Array.isArray(value) ? value : {};

  const methodName =
    shippingMethod.methodName ||
    shippingMethod.name ||
    shippingMethod.title ||
    shippingMethod.label ||
    "";

  const cost = Math.max(
    toNumber(
      shippingMethod.cost ??
      shippingMethod.price ??
      shippingMethod.amount ??
      shippingMethod.shippingCost
    ),
    0
  );

  const rawEstimatedDays =
    shippingMethod.estimatedDays ??
    shippingMethod.deliveryDays ??
    shippingMethod.days ??
    null;

  const estimatedDaysNumber = Number(rawEstimatedDays);

  return {
    methodName: String(methodName || "").trim(),
    cost,
    estimatedDays: Number.isFinite(estimatedDaysNumber)
      ? estimatedDaysNumber
      : null,
  };
}

export async function POST(req) {
  let session = null;

  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری خود شوید" },
        { status: 401 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const {
      addressId,
      paymentMethod = "cod",
      paymentGateway = "zibal",
      shippingMethod = {},
      shippingMethodId = "",
      customerNote = "",
    } = body;

    const normalizedShippingMethod = normalizeShippingMethod(shippingMethod);




    if (!addressId) {
      return NextResponse.json(
        { message: "آدرس ارسال الزامی است" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(addressId)) {
      return NextResponse.json(
        { message: "شناسه آدرس نامعتبر است" },
        { status: 400 }
      );
    }

    if (!["cod", "online"].includes(paymentMethod)) {
      return NextResponse.json(
        { message: "روش پرداخت نامعتبر است" },
        { status: 400 }
      );
    }

    const normalizedPaymentGateway = paymentMethod === "online"
      ? (["zibal", "sep"].includes(paymentGateway) ? paymentGateway : "zibal")
      : "";

    const address = await AddressModel.findById(addressId).lean();


    if (!address) {
      return NextResponse.json(
        { message: "آدرس مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    if (String(address.user) !== String(user._id)) {
      return NextResponse.json(
        { message: "این آدرس متعلق به کاربر فعلی نیست" },
        { status: 403 }
      );
    }

    const cart = await CartModel.findOne({ user: user._id })
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();


    if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
      return NextResponse.json(
        { message: "سبد خرید شما خالی است" },
        { status: 400 }
      );
    }

    const normalizedCartItems = cart.items.map((item, index) => {
      const normalizedProductId = getProductId(item?.product);
      const normalizedVariantId = normalizeVariantId(item?.variant?.variantId);

      return {
        original: item,
        index,
        productId: normalizedProductId,
        variantId: normalizedVariantId,
        quantity: Number(item?.quantity) || 0,
      };
    });



    const invalidCartItems = normalizedCartItems.filter(
      (item) =>
        !item.productId || !mongoose.Types.ObjectId.isValid(item.productId)
    );

    if (invalidCartItems.length > 0) {

      return NextResponse.json(
        {
          message: "یکی از آیتم‌های سبد خرید نامعتبر است",
          invalidItems: invalidCartItems.map((item) => ({
            index: item.index,
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
        { status: 400 }
      );
    }

    const productIds = [
      ...new Set(normalizedCartItems.map((item) => item.productId)),
    ];


    const products = await ProductModel.find({
      _id: { $in: productIds },
    }).lean();



    const productsMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    const missingProducts = normalizedCartItems.filter(
      (item) => !productsMap.has(item.productId)
    );

    if (missingProducts.length > 0) {

      return NextResponse.json(
        {
          message: "یکی از محصولات سبد خرید یافت نشد",
          missingItems: missingProducts.map((item) => ({
            index: item.index,
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
        { status: 404 }
      );
    }

    const orderItems = [];
    let subtotal = 0;
    let itemsDiscount = 0;

    for (const cartItemInfo of normalizedCartItems) {
      const productId = cartItemInfo.productId;
      const variantId = cartItemInfo.variantId;
      const quantity = cartItemInfo.quantity;

      const product = productsMap.get(productId);



      if (!product) {
        return NextResponse.json(
          { message: "یکی از محصولات سبد خرید یافت نشد" },
          { status: 404 }
        );
      }

      if (product.status !== "in_stock") {
        return NextResponse.json(
          { message: `محصول "${product.title}" در حال حاضر قابل سفارش نیست` },
          { status: 400 }
        );
      }

      let selectedVariant = null;

      if (variantId) {
        selectedVariant = product.variants?.find(
          (variant) => variant._id.toString() === variantId
        );



        if (!selectedVariant) {
          return NextResponse.json(
            {
              message: `تنوع انتخاب‌شده برای محصول "${product.title}" معتبر نیست`,
            },
            { status: 400 }
          );
        }
      }

      if (quantity < 1) {
        return NextResponse.json(
          { message: `تعداد محصول "${product.title}" نامعتبر است` },
          { status: 400 }
        );
      }

      let itemPricing;

      try {
        itemPricing = getOrderItemPricing(product, user, variantId || null);
      } catch (error) {
        if (error.message === "VARIANT_NOT_FOUND") {
          return NextResponse.json(
            {
              message: `تنوع انتخاب‌شده برای محصول "${product.title}" معتبر نیست`,
            },
            { status: 400 }
          );
        }

        throw error;
      }

      const basePrice = itemPricing.basePrice;
      const discountPercent = itemPricing.discountPercent;
      const finalUnitPrice = itemPricing.finalPrice;
      const availableStock = itemPricing.quantityAvailable;
      if (finalUnitPrice <= 0) {
        return NextResponse.json(
          { message: `قیمت محصول "${product.title}" نامعتبر است` },
          { status: 400 }
        );
      }



      if (availableStock < quantity) {
        return NextResponse.json(
          {
            message: `موجودی محصول "${product.title}" کافی نیست`,
          },
          { status: 400 }
        );
      }

      const itemSubtotal = basePrice * quantity;
      const itemFinalTotal = finalUnitPrice * quantity;
      const itemDiscount = itemSubtotal - itemFinalTotal;

      subtotal += itemSubtotal;
      itemsDiscount += itemDiscount;

      orderItems.push({
        product: product._id,
        productSnapshot: {
          title: product.title || "",
          slug: product.slug || "",
          thumbnail: product.thumbnail || product.images?.[0] || "",
          sku: product.sku || "",
          hesabfa: {
            itemId: product.hesabfa?.itemId ?? null,
            code: product.hesabfa?.code || "",
          },
        },
        variant: {
          variantId: selectedVariant?._id || null,
          name: selectedVariant?.name || "",
          sku: selectedVariant?.sku || "",
          hesabfa: {
            itemId: selectedVariant?.hesabfa?.itemId ?? null,
            code: selectedVariant?.hesabfa?.code || "",
          },
          image: selectedVariant?.image || "",
        },
        quantity,
        unitPrice: basePrice,
        discountPercent,
        finalUnitPrice,
        totalPrice: itemFinalTotal,
      });
    }

    const shippingCost = normalizedShippingMethod.cost;
    const couponDiscount = 0;
    const tax = 0;
    const totalPrice =
      subtotal - itemsDiscount - couponDiscount + shippingCost + tax;



    if (totalPrice < 0) {
      return NextResponse.json(
        { message: "مبلغ نهایی سفارش نامعتبر است" },
        { status: 400 }
      );
    }

    const canUseTransactions = await supportsTransactions();


    if (canUseTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    let createdOrder = null;

    try {
      const orderStatus = paymentMethod === "cod" ? "processing" : "pending";
      const paymentStatus = "unpaid";
      const dbOptions = getSessionOptions(session);

      const createdOrders = await OrderModel.create(
        [
          {
            user: user._id,
            items: orderItems,
            pricing: {
              subtotal,
              itemsDiscount,
              couponDiscount,
              shippingCost,
              tax,
              totalPrice,
            },
            orderStatus,
            payment: {
              method: paymentMethod,
              gateway: normalizedPaymentGateway,
              status: paymentStatus,
              amount: totalPrice,
            },
            shippingAddress: {
              recipientName: address.fullName,
              recipientPhone: address.phone,
              province: address.province,
              city: address.city,
              address: address.addressLine,
              postalCode: address.postalCode,
              plaque: address.plaque || "",
              unit: address.unit || "",
            },
            shippingMethod: {
              methodName: normalizedShippingMethod.methodName,
              cost: shippingCost,
              estimatedDays: normalizedShippingMethod.estimatedDays,
            },

            customerNote,
          },
        ],
        dbOptions
      );

      createdOrder = createdOrders[0];



      if (paymentMethod === "cod") {
        for (const item of orderItems) {
          if (item.variant?.variantId) {
            const product = await ProductModel.findOne(
              {
                _id: item.product,
                "variants._id": item.variant.variantId,
              },
              null,
              dbOptions
            );


            if (!product) {
              throw new Error("PRODUCT_VARIANT_NOT_FOUND");
            }

            const variant = product.variants.id(item.variant.variantId);

            if (!variant) {
              throw new Error("PRODUCT_VARIANT_NOT_FOUND");
            }

            if ((variant.stock || 0) < item.quantity) {
              throw new Error("INSUFFICIENT_VARIANT_STOCK");
            }

            variant.stock -= item.quantity;
            product.totalStock = Math.max(
              0,
              Number(product.totalStock || 0) - item.quantity
            );
            product.totalSold = Number(product.totalSold || 0) + item.quantity;

            if (product.totalStock <= 0) {
              product.status = "out_of_stock";
            }

            await product.save(dbOptions);
          } else {
            const product = await ProductModel.findById(
              item.product,
              null,
              dbOptions
            );



            if (!product) {
              throw new Error("PRODUCT_NOT_FOUND");
            }

            const currentStock = Number(
              product.totalStock ?? product.stock ?? 0
            );

            if (currentStock < item.quantity) {
              throw new Error("INSUFFICIENT_PRODUCT_STOCK");
            }

            if (typeof product.totalStock === "number") {
              product.totalStock -= item.quantity;
              if (product.totalStock < 0) product.totalStock = 0;
            }

            if (typeof product.stock === "number") {
              product.stock -= item.quantity;
              if (product.stock < 0) product.stock = 0;
            }

            product.totalSold = Number(product.totalSold || 0) + item.quantity;

            const finalStock = Number(product.totalStock ?? product.stock ?? 0);
            if (finalStock <= 0) {
              product.status = "out_of_stock";
            }

            await product.save(dbOptions);
          }
        }

        await CartModel.updateOne(
          { _id: cart._id },
          {
            $set: {
              items: [],
            },
          },
          dbOptions
        );


      }

      if (session) {
        await session.commitTransaction();
      }

      await notifyOrderStatusChanged({
        userId: createdOrder.user,
        orderId: createdOrder._id,
        status: createdOrder.orderStatus,
      });

      return NextResponse.json(
        {
          message: "سفارش با موفقیت ثبت شد",
          order: {
            _id: createdOrder._id,
            orderNumber: createdOrder.orderNumber,
            orderStatus: createdOrder.orderStatus,
            paymentStatus: createdOrder.payment?.status || "unpaid",
            totalPrice: createdOrder.pricing?.totalPrice || 0,
          },
        },
        { status: 201 }
      );

    } catch (error) {
      if (session) {
        await session.abortTransaction();
      }


      if (error.message === "PRODUCT_VARIANT_NOT_FOUND") {
        return NextResponse.json(
          { message: "تنوع یکی از محصولات یافت نشد" },
          { status: 400 }
        );
      }

      if (
        error.message === "INSUFFICIENT_VARIANT_STOCK" ||
        error.message === "INSUFFICIENT_PRODUCT_STOCK"
      ) {
        return NextResponse.json(
          { message: "موجودی یکی از محصولات کافی نیست" },
          { status: 400 }
        );
      }

      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "یکی از محصولات یافت نشد" },
          { status: 404 }
        );
      }

      throw error;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  } catch (error) {
    console.error("POST /api/orders error:", error);

    return NextResponse.json(
      {
        message: "خطای سرور، لطفاً دوباره تلاش کنید",
        error:
          process.env.NODE_ENV === "development"
            ? error?.message || "UNKNOWN_ERROR"
            : undefined,
      },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری خود شوید" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    const page = Math.max(Number(searchParams.get("page")) || 1, 1);
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit")) || 10, 1),
      50
    );

    const orderStatus = searchParams.get("orderStatus");
    const paymentStatus = searchParams.get("paymentStatus");

    const allowedOrderStatuses = [
      "pending",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
    ];

    const allowedPaymentStatuses = [
      "unpaid",
      "pending",
      "paid",
      "failed",
      "refunded",
      "cancelled",
    ];

    const query = {
      user: user._id,
    };

    if (orderStatus) {
      if (!allowedOrderStatuses.includes(orderStatus)) {
        return NextResponse.json(
          { message: "فیلتر وضعیت سفارش نامعتبر است" },
          { status: 400 }
        );
      }

      query.orderStatus = orderStatus;
    }

    if (paymentStatus) {
      if (!allowedPaymentStatuses.includes(paymentStatus)) {
        return NextResponse.json(
          { message: "فیلتر وضعیت پرداخت نامعتبر است" },
          { status: 400 }
        );
      }

      query["payment.status"] = paymentStatus;
    }

    const skip = (page - 1) * limit;

    const [orders, totalOrders] = await Promise.all([
      OrderModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          "_id orderNumber items pricing orderStatus payment shippingMethod createdAt"
        )
        .lean(),

      OrderModel.countDocuments(query),
    ]);

    const formattedOrders = orders.map((order) => ({
      _id: order._id,
      orderNumber: order.orderNumber || "",
      orderStatus: order.orderStatus,
      paymentStatus: order.payment?.status || "unpaid",
      paymentMethod: order.payment?.method || "",
      totalPrice: order.pricing?.totalPrice || 0,
      subtotal: order.pricing?.subtotal || 0,
      shippingCost: order.pricing?.shippingCost || 0,
      totalItems: Array.isArray(order.items)
        ? order.items.reduce(
          (total, item) => total + (Number(item.quantity) || 0),
          0
        )
        : 0,
      itemsPreview: Array.isArray(order.items)
        ? order.items.slice(0, 3).map((item) => ({
          title: item.productSnapshot?.title || "",
          thumbnail: item.productSnapshot?.thumbnail || "",
          quantity: item.quantity || 0,
          variantName: item.variant?.name || "",
        }))
        : [],
      shippingMethod: {
        methodName: order.shippingMethod?.methodName || "",
        trackingNumber: order.shippingMethod?.trackingNumber || "",
        trackingUrl: order.shippingMethod?.trackingUrl || "",
      },
      createdAt: order.createdAt,
    }));

    const totalPages = Math.ceil(totalOrders / limit);

    return NextResponse.json(
      {
        orders: formattedOrders,
        pagination: {
          page,
          limit,
          totalOrders,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/orders error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
