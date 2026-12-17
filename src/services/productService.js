import axios from "axios";
import { unwrapApiResponse } from "../utils/apiResponse";

const API_URL = `${process.env.REACT_APP_API_URL}/mpmart/`;

export const fetchProductList = async () => {
  console.log("product service");
  const response = await axios.get(API_URL + `fetchProductList`);
  const payload = unwrapApiResponse(response.data);
  return Array.isArray(payload) ? payload : [];
};





 
 
  