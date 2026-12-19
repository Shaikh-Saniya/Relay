import { apiClient } from "@/lib/api-client";

export const contactService = {
  async getContacts() {
    const response = await apiClient.get("/contacts");
    return response.data.contacts || [];
  },

  async addContact(email) {
    const response = await apiClient.post("/contacts", { email });
    return response.data.contact;
  },

  async removeContact(contactUserId) {
    const response = await apiClient.delete(
      `/contacts/${contactUserId}`
    );
    return response.data;
  }
};
