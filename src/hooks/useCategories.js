// src/hooks/useCategories.js
import { useQuery } from "@tanstack/react-query";
import { getCategories } from "../services/categoryService";

export const useCategories = () => {
  return useQuery(["categories"], getCategories, {
    staleTime: 10 * 60 * 1000, // cache for 10 mins
    retry: 2,
  });
};
