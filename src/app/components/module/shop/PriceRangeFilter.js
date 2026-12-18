"use client";

import { useEffect, useId, useState } from "react";
import { FiDollarSign } from "react-icons/fi";
import { hasPrice } from "./shopFilterUtils";

const MIN_LIMIT = 0;
const MAX_LIMIT = 100000000;
const STEP = 100000;

function clamp(value, fallback) {
  if (!hasPrice(value)) return fallback;

  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, Number(value)));
}

function normalizeRange(minPrice, maxPrice) {
  const min = clamp(minPrice, MIN_LIMIT);
  const max = clamp(maxPrice, MAX_LIMIT);

  return [Math.min(min, max), Math.max(min, max)];
}

function formatPrice(value) {
  return `${value.toLocaleString("fa-IR")} تومان`;
}

export default function PriceRangeFilter({
  minPrice,
  maxPrice,
  updateFilter,
}) {
  const id = useId();
  const [values, setValues] = useState(() =>
    normalizeRange(minPrice, maxPrice)
  );

  useEffect(() => {
    setValues(normalizeRange(minPrice, maxPrice));
  }, [minPrice, maxPrice]);

  const [minValue, maxValue] = values;

  function applyRange() {
    updateFilter("priceRange", {
      minPrice: minValue === MIN_LIMIT ? "" : String(minValue),
      maxPrice: maxValue === MAX_LIMIT ? "" : String(maxValue),
    });
  }

  return (
    <fieldset className="min-w-0 p-4">
      <legend className="sr-only">محدوده قیمت محصولات</legend>

      <div className="mb-5 flex items-center gap-2 text-text-dark">
        <FiDollarSign
          aria-hidden="true"
          className="h-4 w-4 text-action"
        />
        <h3 className="text-sm font-bold">محدوده قیمت</h3>
      </div>

      <div className="space-y-5">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${id}-min`}
              className="text-xs text-text-muted"
            >
              از
            </label>

            <output
              htmlFor={`${id}-min`}
              className="text-xs font-semibold text-text-dark"
            >
              {formatPrice(minValue)}
            </output>
          </div>

          <input
            id={`${id}-min`}
            type="range"
            dir="ltr"
            min={MIN_LIMIT}
            max={MAX_LIMIT}
            step={STEP}
            value={minValue}
            aria-label="حداقل قیمت"
            aria-valuetext={formatPrice(minValue)}
            onChange={(event) => {
              const value = Number(event.target.value);

              setValues((previous) => [
                Math.min(value, previous[1]),
                previous[1],
              ]);
            }}
            className="
              block h-6 w-full cursor-pointer accent-action
              focus-visible:outline-2 focus-visible:outline-offset-4
              focus-visible:outline-action
            "
          />
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${id}-max`}
              className="text-xs text-text-muted"
            >
              تا
            </label>

            <output
              htmlFor={`${id}-max`}
              className="text-xs font-semibold text-text-dark"
            >
              {formatPrice(maxValue)}
            </output>
          </div>

          <input
            id={`${id}-max`}
            type="range"
            dir="ltr"
            min={MIN_LIMIT}
            max={MAX_LIMIT}
            step={STEP}
            value={maxValue}
            aria-label="حداکثر قیمت"
            aria-valuetext={formatPrice(maxValue)}
            onChange={(event) => {
              const value = Number(event.target.value);

              setValues((previous) => [
                previous[0],
                Math.max(value, previous[0]),
              ]);
            }}
            className="
              block h-6 w-full cursor-pointer accent-action
              focus-visible:outline-2 focus-visible:outline-offset-4
              focus-visible:outline-action
            "
          />
        </div>

        <button
          type="button"
          onClick={applyRange}
          className="
            min-h-10 w-full rounded-md border border-border
            bg-light-gray px-3 py-2 text-xs font-semibold
            text-action transition-colors hover:border-primary
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-action
          "
        >
          اعمال محدوده قیمت
        </button>
      </div>
    </fieldset>
  );
}