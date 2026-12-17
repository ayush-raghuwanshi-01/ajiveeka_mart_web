// src/services/categoryService.js
import axios from "axios";
import { unwrapApiResponse } from "../utils/apiResponse";

const API_URL = `${process.env.REACT_APP_API_URL}/mpmart/`;

// Cache categories to avoid duplicate API calls across components
let cachedCategories = null;
let fetchPromise = null;

export const getCategories = async () => {
  // Return cached data if available
  if (cachedCategories) return cachedCategories;

  // If a fetch is already in progress, wait for it
  if (fetchPromise) return fetchPromise;

  fetchPromise = axios.get(API_URL + `fetchCategoriesWithChild`)
    .then(response => {
      const payload = unwrapApiResponse(response.data);
      cachedCategories = Array.isArray(payload) ? payload : response.data;
      fetchPromise = null;
      return cachedCategories;
    })
    .catch(err => {
      fetchPromise = null;
      throw err;
    });

  return fetchPromise;
};
