
import mongoose from "mongoose";
import { Contact } from "./contact.model.js";
import { User } from "../../models/user.js";

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const addContact = async (ownerId, email) => {
  if (typeof email !== "string" || !email.trim()) {
    throw createError(400, "Email address is required");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalizedEmail)) {
    throw createError(400, "Please enter a valid email address");
  }

  // Find only registered Exchango users.
  const contactUser = await User.findOne({
    email: normalizedEmail
  }).select("_id name username email avatar about");

  if (!contactUser) {
    throw createError(
      404,
      "This user is not registered on Exchango"
    );
  }

  // Prevent users from adding themselves.
  if (contactUser._id.toString() === ownerId) {
    throw createError(400, "You cannot add yourself as a contact");
  }

  // Prevent duplicate contacts.
  const existingContact = await Contact.findOne({
    owner: ownerId,
    contactUser: contactUser._id
  });

  if (existingContact) {
    throw createError(409, "This contact is already in your contact list");
  }

  try {
    const contact = await Contact.create({
      owner: ownerId,
      contactUser: contactUser._id
    });

    return {
      _id: contact._id,
      contactUser: {
        _id: contactUser._id,
        name: contactUser.name,
        username: contactUser.username,
        email: contactUser.email,
        avatar: contactUser.avatar,
        about: contactUser.about
      },
      createdAt: contact.createdAt
    };
  } catch (error) {
    // Handles two simultaneous requests for the same contact.
    if (error.code === 11000) {
      throw createError(
        409,
        "This contact is already in your contact list"
      );
    }

    throw error;
  }
};

export const getContacts = async (ownerId) => {
  return Contact.find({ owner: ownerId })
    .populate({
      path: "contactUser",
      select: "name username email avatar about"
    })
    .sort({ createdAt: -1 })
    .lean();
};

export const removeContact = async (ownerId, contactUserId) => {
  if (!mongoose.isValidObjectId(contactUserId)) {
    throw createError(400, "Invalid contact ID");
  }

  const contact = await Contact.findOneAndDelete({
    owner: ownerId,
    contactUser: contactUserId
  });

  if (!contact) {
    throw createError(404, "Contact not found in your contact list");
  }

  return {
    message: "Contact removed successfully"
  };
};
