"use client";

import { useCallback, useEffect, useState } from "react";

export default function useAdminPosters() {
  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPosters = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/admin/posters", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "خطا در دریافت لیست پوسترها");
      }

      setPosters(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      setPosters([]);
      setError(err.message || "خطا در دریافت لیست پوسترها");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosters();
  }, [fetchPosters]);

  return {
    posters,
    loading,
    error,
    refetch: fetchPosters,
  };
}
