
import { hesabfaRequest } from '@/lib/hesabfa/client';
import Product from '@/models/Product';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // 1. دریافت کالاها از حسابفا
    // فیلترها را می‌توان بر اساس مستندات تنظیم کرد (مثلاً فقط کالاهای فعال)
    const items = await hesabfaRequest('item/getitems', {
      options: {
        includeQuantity: true, // برای دریافت موجودی انبار
        includePriceLists: true // برای دریافت لیست قیمت‌ها (عادی و همکار)
      }
    });

    // 2. همگام‌سازی با MongoDB (Bulk Write برای سرعت بالا)
    const operations = items.map(item => ({
      updateOne: {
        filter: { 'hesabfa.code': item.Code }, // استفاده از کد کالا به عنوان کلید یکتا
        update: {
          $set: {
            title: item.Name,
            sku: item.Code,
            price: item.SellPrice, // قیمت فروش اصلی
            stock: item.Quantity,
            'hesabfa.itemId': item.Id,
            'hesabfa.code': item.Code,
            'hesabfa.lastSyncAt': new Date(),
          }
        },
        upsert: true // اگر نبود ساخته شود
      }
    }));

    await Product.bulkWrite(operations);

    return NextResponse.json({ success: true, count: items.length });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
