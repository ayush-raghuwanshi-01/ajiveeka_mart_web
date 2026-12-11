import api from "./api";

const BASE = process.env.REACT_APP_API_URL || "";

//fetch /save user  details for (department/warehouse)
const DEPARTMENT_USER_DETAILS = `${BASE}/department/fetchUserDetail`;
const UPDATE_DEPARTMENT_USER_PROFILE = `${BASE}/department/editProfile`;

//fetch /save  edit profile data for shg
const SHG_DETAILS = `${BASE}/department/getShgDetailsForEditPage`;
const UPDATE_SHG_PROFILE = `${BASE}/department/updateShgDetailsForEditPage`;

//fetch /save  edit profile data for customer 
const CUSTOMER_DETAILS = `${BASE}/mpmartv/getCustomerDetailsForEditPage`;
const UPDATE_CUSTOMER_PROFILE = `${BASE}/mpmartv/updateCustomerDetailsForEditPage`;

//pincode lookup (DB)
const PINCODE_LOOKUP = (pin) => `${BASE}/department/pincode/${pin}`;


// ============================================================
//              Department/Warehouse 
// ============================================================

export const getUserDetails = async () => {
  try {
    const { data } = await api.get(DEPARTMENT_USER_DETAILS, {
      withCredentials: true,
    });
    return data;
  } catch (err) {
    console.error("Get Profile Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};

export const saveProfile = async (userData) => {
  try {
    console.log('userdata for save ', userData)
    const { data } = await api.post(UPDATE_DEPARTMENT_USER_PROFILE, userData, {
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });
    return data;
  } catch (err) {
    console.error("Add Department User Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};


// ============================================================
//              SHG 
// ============================================================

export const getSHGDetails = async (shgId) => {
  try {
    const res = await api.get(SHG_DETAILS, {
      params: { shgId },
      withCredentials: true,
    });

    console.log("API Response >>>>", res);
    console.log("Response Data >>>>", res.data);

    // Validate backend response structure
    if (res.data?.status !== "success") {
      throw new Error(res.data?.message || "Failed to fetch SHG details");
    }

    // Return only the SHG data object
    return res.data.data;

  } catch (err) {
    console.error("Fetch SHG Details Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};

export const updateSHGProfile = async (form) => {
  try {
    const payload = {
      shgGroupCode: form.shgGroupCode,
      mobileHolderName: form.name,
      mobileHolderDesignation: form.designation,
      regMobileNo: form.mobileNo,
      altMobileNo: form.alternateMobileNo,
    };

    const res = await api.post(UPDATE_SHG_PROFILE, payload, {
      withCredentials: true,
    });

    // Check backend response status
    if (res.data?.status !== "success") {
      throw new Error(res.data?.errorMessage || "SHG update failed");
    }

    // Return whole response for UI handling
    return {
      successMessage: res.data.successMessage,
      status: res.data.status
    };

  } catch (err) {
    console.error("SHG Update Error", err);

    // Return a readable error for your UI
    throw {
      errorMessage: err?.response?.data?.message || err?.message || "Update failed",
      status: "error"
    };
  }
};


// ============================================================
//              Customer 
// ============================================================

// Simulate fetching Customer details
export const getCustomerDetails = async (userId) => {

  try {
    const res = await api.get(CUSTOMER_DETAILS, {
      params: { userId },
      withCredentials: true,
    });

    // Validate backend response structure
    if (res.data?.status !== "success") {
      throw new Error(res.data?.errorMessage || "Failed to fetch SHG details");
    }
    // Return only the customer data object
    return res.data.data;

  } catch (err) {
    console.error("Fetch SHG Details Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }

};


// Simulate updating Customer profile
export const updateCustomerProfile = async (formData) => {

  try {
    console.log('customer for save ', formData)
    const { data } = await api.post(UPDATE_CUSTOMER_PROFILE, formData, {
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });
    return data;
  } catch (err) {
    console.error("customer User Error", err);
    throw err?.response?.data ?? err?.message ?? err;
  }
};



export const fetchDistrict = async () => {
  try {

    const endpoint = 'department/fetchDistrictDemography';
    const fullURL = `${process.env.REACT_APP_API_URL}/${endpoint}`;
    const response = await api.get(fullURL);
    if (response.data.aaData) {
      return response.data.aaData;
    }
  } catch (error) {
    console.error("Error fetching districts:", error);
  } finally {
    
  }
};
export const lookupPincode = async (pin) => {
  const res = await api.get(PINCODE_LOOKUP(pin), { withCredentials: true });
  return res.data;
};