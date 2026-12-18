"use client";

import Slideres from "./Slideres";

export default function LastSlider() {
  return (
    <div className="container mx-auto mt-10">
      <Slideres
        type="last"
        wrapperClassName="w-full"
        showPagination
        roundedClassName="rounded-2xl"
      />
    </div>
  );
}