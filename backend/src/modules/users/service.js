
import { apiClient } from "@/lib/api-client";

export const searchUserByEmail = async (email) => {
  const response = await apiClient.get("/users/search", {
    params: {
      email: email.trim().toLowerCase()
    }
  });

  return response.data.user;
};
