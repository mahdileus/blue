"use client";

import { useEffect, useState } from "react";

import AddressCard from "./AddressCard";
import AddressModal from "./AddressModal";
import CheckoutIcon from "./CheckoutIcons";
import { sectionClass, secondaryClass } from "./checkoutUi";

export default function AddressSection({ checkout }) {
  const {
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    loadingAddresses,
    refetchAddresses,
    isPlacingOrder,
  } = checkout;

  const addressList = Array.isArray(addresses) ? addresses : [];

  const [showModal, setShowModal] = useState(false);
  const [didAutoOpen, setDidAutoOpen] = useState(false);

  useEffect(() => {
    // فقط پس از دریافت آرایه آدرس‌ها، فرم خالی به‌صورت خودکار باز شود.
    if (
      !didAutoOpen &&
      !loadingAddresses &&
      Array.isArray(addresses) &&
      addresses.length === 0
    ) {
      setShowModal(true);
      setDidAutoOpen(true);
    }
  }, [addresses, didAutoOpen, loadingAddresses]);

  useEffect(() => {
    if (
      loadingAddresses ||
      !Array.isArray(addresses) ||
      !addresses.length ||
      isPlacingOrder
    ) {
      return;
    }

    const selectedExists = addresses.some(
      (address) => String(address._id) === String(selectedAddressId)
    );

    if (!selectedExists) {
      const preferred =
        addresses.find((address) => address.isDefault) || addresses[0];

      setSelectedAddressId?.(String(preferred._id));
    }
  }, [
    addresses,
    loadingAddresses,
    selectedAddressId,
    setSelectedAddressId,
    isPlacingOrder,
  ]);

  return (
    <section aria-labelledby="checkout-address-title" className={sectionClass}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CheckoutIcon name="location" className="h-5 w-5 text-action" />

          <h2 id="checkout-address-title" className="text-base font-bold text-text-dark">
            آدرس تحویل
          </h2>
        </div>

        <button
          type="button"
          disabled={loadingAddresses || isPlacingOrder}
          onClick={() => setShowModal(true)}
          className={secondaryClass}
        >
          <CheckoutIcon name="plus" className="h-4 w-4" />
          آدرس جدید
        </button>
      </div>

      {loadingAddresses ? (
        <p role="status" className="bg-light-gray p-4 text-sm text-text-muted">
          در حال دریافت آدرس‌ها…
        </p>
      ) : addressList.length === 0 ? (
        <p className="rounded-sm border border-dashed border-border p-5 text-sm leading-7 text-text-muted">
          برای دریافت سفارش، یک آدرس ثبت کنید.
        </p>
      ) : (
        <fieldset className="space-y-3">
          <legend className="sr-only">انتخاب آدرس تحویل</legend>

          {addressList.map((address) => (
            <AddressCard
              key={String(address._id)}
              address={address}
              selected={String(selectedAddressId) === String(address._id)}
              disabled={Boolean(isPlacingOrder)}
              onSelect={() => setSelectedAddressId?.(String(address._id))}
            />
          ))}
        </fieldset>
      )}

      <AddressModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={async (newAddress) => {
          await refetchAddresses?.();

          if (newAddress?._id) {
            setSelectedAddressId?.(String(newAddress._id));
          }
        }}
      />
    </section>
  );
}