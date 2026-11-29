import { useEffect, useState } from "react";
import api from "../Api";

// branches comes back as an array, or as a JSON string from older rows
const parseBranches = (branches) => {
  if (Array.isArray(branches)) return branches;
  if (typeof branches === "string" && branches.trim()) {
    try {
      const parsed = JSON.parse(branches);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

// Active standards from Standard & Subject management:
// [{ id, name, previousYear, branchType: "MEDIUM" | "GROUP", branches: [...] , ... }]
const useStandards = () => {
  const [standards, setStandards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get("/simple/standards")
      .then((res) => {
        if (!alive) return;
        setStandards((res.data.data || []).map((s) => ({ ...s, branches: parseBranches(s.branches) })));
      })
      .catch((err) => console.error("Error fetching standards", err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { standards, loading };
};

// "Medium" or "Group", for labels like "Select Medium"
export const branchLabel = (std) => (std?.branchType === "GROUP" ? "Group" : "Medium");

export default useStandards;
