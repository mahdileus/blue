"use client";

import Slideres from "./Slideres";

export default function MiddleSlider() {
  return (
    <div className="container mx-auto mt-10">
      <Slideres
        type="middle"
        wrapperClassName="w-full"
        showPagination
        roundedClassName="rounded-2xl"
      />
    </div>
  );
}