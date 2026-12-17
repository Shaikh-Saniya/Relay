
import {
  addContact,
  getContacts,
  removeContact
} from "./contact.service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal server error"
  });
};

export const addContactController = async (req, res) => {
  try {
    const contact = await addContact(
      req.user.id,
      req.body.email
    );

    return res.status(201).json({
      success: true,
      message: "Contact added successfully",
      contact
    });
  } catch (error) {
    return handleError(error, res);
  }
};

export const getContactsController = async (req, res) => {
  try {
    const contacts = await getContacts(req.user.id);

    return res.status(200).json({
      success: true,
      count: contacts.length,
      contacts
    });
  } catch (error) {
    return handleError(error, res);
  }
};

export const removeContactController = async (req, res) => {
  try {
    const result = await removeContact(
      req.user.id,
      req.params.contactUserId
    );

    return res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    return handleError(error, res);
  }
};
