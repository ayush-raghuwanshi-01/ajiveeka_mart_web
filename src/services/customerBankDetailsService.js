import api from "./api";

const BASE_URL = process.env.REACT_APP_API_URL;

/**
 * Get all bank accounts for the currently logged-in customer.
 */
export const fetchCustomerBankDetails = async () => {
  const response = await api.get(
    `${BASE_URL}/customer/getCustomerBankDetails`,
    {
      withCredentials: true,
    }
  );
  


  if (response.data && response.data.status === true) {
    return Array.isArray(response.data.data) ? response.data.data : [];
  }
  
  return [];
};

/**
 * Save a new bank account for the currently logged-in customer.
 */
export const saveCustomerBankDetails = async (bankDetails) => {
  const response = await api.post(
    `${BASE_URL}/customer/saveCustomerBankDetails`,
    {
      bankName: bankDetails.bankName,
      branchName: bankDetails.branchName,
      ifscCode: bankDetails.ifscCode,
      accountNo: bankDetails.accountNo,
      confirmAccountNo: bankDetails.confirmAccountNo,
      isDefault: bankDetails.isDefault,
    },
    {
      withCredentials: true,
    }
  );

  return response.data;
};

/**
 * Set an existing bank account as the default account.
 */
export const setDefaultCustomerBankDetails = async (bankId) => {
  const response = await api.put(
    `${BASE_URL}/customer/setDefaultCustomerBankDetails/${bankId}`,
    {},
    {
      withCredentials: true,
    }
  );

  return response.data;
};


export const fetchWcdBanks = async () => {
  const response = await api.get(
    `${BASE_URL}/department/fetchWcdBanks`,
    { withCredentials: true }
  );

  const body = response.data;
  return Array.isArray(body?.data) ? body.data : [];
};


export const fetchBranchesByIfsc = async (ifsc) => {
  const response = await api.get(
    `${BASE_URL}/department/fetchBranchesByIfsc`,
    {
      params: {
        ifsc: ifsc
      },
      withCredentials: true
    }
  );

  const body = response.data;
  return Array.isArray(body?.data) ? body.data : [];
};