"use client";

import { useRef, useState } from "react";
import { FiMapPin, FiPlus } from "react-icons/fi";

import { useAddresses } from "@/hooks/useAddresses";

import AddressCard from "./AddressCard";
import AddressFormModal from "./AddressFormModal";
import AddressDeleteModal from "./AddressDeleteModal";
import AddressEmptyState from "./AddressEmptyState";

import {
  addressPrimaryClass,
  getErrorMessage,
} from "./addressUi";

export default function AddressesView() {
  const {
    addresses = [],
    isLoading,
    isError,
    error,

    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,

    isCreating,
    isUpdating,
    isDeleting,
    isSettingDefault,

    deletingId,
    updatingId,
    settingDefaultId,
  } = useAddresses();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [localAction, setLocalAction] = useState(null);
  const [actionError, setActionError] = useState("");

  const actionLock = useRef(false);

  const addressList = Array.isArray(addresses)
    ? addresses.filter(Boolean)
    : [];

  const isBusy = Boolean(
    localAction ||
    isCreating ||
    isUpdating ||
    isDeleting ||
    isSettingDefault
  );

  function openCreateModal() {
    if (actionLock.current || isBusy) return;

    setActionError("");
    setDeleteTarget(null);
    setEditingAddress(null);
    setIsFormOpen(true);
  }

  function openEditModal(address) {
    if (actionLock.current || isBusy) return;

    setActionError("");
    setDeleteTarget(null);
    setEditingAddress(address);
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (actionLock.current || isBusy) return;

    setIsFormOpen(false);
    setEditingAddress(null);
  }

  function openDeleteModal(address) {
    if (actionLock.current || isBusy) return;

    setActionError("");
    setDeleteTarget(address);
  }

  function closeDeleteModal() {
    if (actionLock.current || isBusy) return;
    setDeleteTarget(null);
  }

  async function handleSubmit(formData) {
    if (actionLock.current) {
      throw new Error("لطفاً تا پایان عملیات فعلی صبر کنید.");
    }

    actionLock.current = true;

    const editingId = editingAddress?._id;

    setLocalAction({
      type: editingId ? "update" : "create",
      id: editingId ? String(editingId) : "",
    });

    try {
      if (editingId) {
        await updateAddress(editingId, formData);
      } else {
        await createAddress(formData);
      }

      setIsFormOpen(false);
      setEditingAddress(null);
    } finally {
      actionLock.current = false;
      setLocalAction(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget?._id) {
      throw new Error("شناسه آدرس معتبر نیست.");
    }

    if (actionLock.current) {
      throw new Error("لطفاً تا پایان عملیات فعلی صبر کنید.");
    }

    const id = deleteTarget._id;

    actionLock.current = true;
    setLocalAction({ type: "delete", id: String(id) });

    try {
      await deleteAddress(id);
      setDeleteTarget(null);
    } finally {
      actionLock.current = false;
      setLocalAction(null);
    }
  }

  async function handleSetDefault(address) {
    if (
      actionLock.current ||
      isBusy ||
      address.isDefault
    ) {
      return;
    }

    if (!address._id) {
      setActionError("شناسه آدرس معتبر نیست.");
      return;
    }

    actionLock.current = true;
    setActionError("");

    setLocalAction({
      type: "default",
      id: String(address._id),
    });

    try {
      await setDefaultAddress(address._id);
    } catch (requestError) {
      setActionError(
        getErrorMessage(
          requestError,
          "تنظیم آدرس پیش‌فرض انجام نشد. دوباره تلاش کنید."
        )
      );
    } finally {
      actionLock.current = false;
      setLocalAction(null);
    }
  }

  function isItemBusy(type, id, hookPending, hookId) {
    return (
      (
        localAction?.type === type &&
        localAction.id === String(id)
      ) ||
      (hookPending && String(hookId) === String(id))
    );
  }

  return (
    <div
      dir="rtl"
      className="min-w-0 space-y-5 font-yekan-bakh"
    >
      <section className="rounded-2xl border border-border bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-fourth text-action">
              <FiMapPin
                aria-hidden="true"
                className="h-5 w-5"
                strokeWidth={1.7}
              />
            </span>

            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-8 text-text-dark sm:text-xl">
                آدرس‌های من
              </h1>

              <p className="mt-1 text-xs leading-7 text-text-muted sm:text-sm">
                آدرس‌های تحویل سفارش را ثبت و مدیریت کنید.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={isBusy}
            aria-haspopup="dialog"
            className={`${addressPrimaryClass} shrink-0`}
          >
            <FiPlus aria-hidden="true" className="h-4 w-4" />
            افزودن آدرس
          </button>
        </div>
      </section>

      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-7 text-rose-700"
        >
          {actionError}
        </p>
      )}

      {isLoading ? (
        <>
          <p role="status" className="sr-only">
            در حال دریافت آدرس‌ها
          </p>

          <div
            aria-hidden="true"
            className="grid gap-4 xl:grid-cols-2"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-border bg-white p-5 motion-safe:animate-pulse"
              >
                <div className="h-4 w-1/3 rounded bg-light-gray" />
                <div className="mt-3 h-3 w-1/2 rounded bg-light-gray" />
                <div className="mt-6 h-16 rounded bg-light-gray" />
                <div className="mt-5 h-9 w-2/3 rounded bg-light-gray" />
              </div>
            ))}
          </div>
        </>
      ) : isError ? (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700"
        >
          {getErrorMessage(error, "دریافت آدرس‌ها ناموفق بود.")}
        </p>
      ) : addressList.length === 0 ? (
        <AddressEmptyState onCreate={openCreateModal} />
      ) : (
        <>
          <p className="text-xs text-text-muted">
            {addressList.length.toLocaleString("fa-IR")} آدرس ثبت‌شده
          </p>

          <div className="grid items-stretch gap-4 xl:grid-cols-2">
            {addressList.map((address) => (
              <AddressCard
                key={String(address._id)}
                address={address}
                disabled={isBusy}
                onEdit={() => openEditModal(address)}
                onDelete={() => openDeleteModal(address)}
                onSetDefault={() => handleSetDefault(address)}
                isDeleting={isItemBusy(
                  "delete",
                  address._id,
                  isDeleting,
                  deletingId
                )}
                isUpdating={isItemBusy(
                  "update",
                  address._id,
                  isUpdating,
                  updatingId
                )}
                isSettingDefault={isItemBusy(
                  "default",
                  address._id,
                  isSettingDefault,
                  settingDefaultId
                )}
              />
            ))}
          </div>
        </>
      )}

      {isFormOpen && (
        <AddressFormModal
          key={String(editingAddress?._id || "new-address")}
          open
          onClose={closeFormModal}
          onSubmit={handleSubmit}
          initialData={editingAddress}
          isSubmitting={Boolean(
            isCreating ||
            isUpdating ||
            localAction?.type === "create" ||
            localAction?.type === "update"
          )}
        />
      )}

      {deleteTarget && (
        <AddressDeleteModal
          open
          onClose={closeDeleteModal}
          onConfirm={handleDelete}
          address={deleteTarget}
          isSubmitting={Boolean(
            isDeleting || localAction?.type === "delete"
          )}
        />
      )}
    </div>
  );
}