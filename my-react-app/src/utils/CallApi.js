import axios from "axios";
import { BASE_URL, WEB_URL } from "./constants";

const config = {
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
};

export const callAPI = async (resource) => {
  const { data } = await axios.get(`${BASE_URL}/${resource}`, config);
  return data;
};

export const getAPI = async (resource) => {
  const response = await axios.get(`${WEB_URL}/${resource}`, config);
  return response;
};

export const postAPI = async (resource, data) => {
  const response = await axios.post(`${WEB_URL}/${resource}`, data, config);
  return response;
};

export const handleProductClick = async (id, productID) => {
  console.log("Sending:", {
    user_id: id,
    product_id: productID,
  });
  const response = await postAPI("/browse/create", {
    user_id: id,
    product_id: productID,
  });
  return response;
};