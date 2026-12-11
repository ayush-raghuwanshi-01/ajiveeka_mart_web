import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL}/mpmart/`;

export const fetchProductList = async () => {
  console.log("product service");
  const response = await axios.get(API_URL+`fetchProductList`);
  return response.data; // List<ProductMasterBean>
};





 
 
  