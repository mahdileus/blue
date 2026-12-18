"use client";

import { useEffect, useState } from "react";

export default function usePosters(type = "main") {
  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchPosters = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`/api/posters?type=${type}`, {
          cache: "no-store",
        });

        const data = await res.json();

        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "خطا در دریافت پوسترها");
        }

        if (isMounted) {
          setPosters(Array.isArray(data.data) ? data.data : []);
        }
      } catch (err) {
        if (isMounted) {
          setPosters([]);
          setError(err.message || "خطا در دریافت پوسترها");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPosters();

    return () => {
      isMounted = false;
    };
  }, [type]);

  return {
    posters,
    loading,
    error,
  };
}
