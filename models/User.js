import mongoose from "mongoose";

function emptyToUndefined(value) {
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

const refreshTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      select: false,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "کاربر سایت",
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },

    isPhoneVerified: {
      type: Boolean,
      default: false,
    },

    idCard: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      set: emptyToUndefined,
    },

    email: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
      set: emptyToUndefined,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    addresses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Address",
      },
    ],

    password: {
      type: String,
      select: false,
    },

    avatar: {
      type: String,
      default: "/images/default-avatar.png",
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
      index: true,
    },

    customerType: {
      type: String,
      enum: ["NORMAL", "PARTNER"],
      default: "NORMAL",
      index: true,
    },

    partnerStatus: {
      type: String,
      enum: ["NONE", "PENDING", "APPROVED", "REJECTED"],
      default: "NONE",
      index: true,
    },

    partnerInfo: {
      companyName: {
        type: String,
        default: "",
        trim: true,
      },

      nationalId: {
        type: String,
        default: "",
        trim: true,
      },

      phone: {
        type: String,
        default: "",
        trim: true,
      },
      storeDocument: {
        type: String,
        default: "",
      },

      description: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1000,
      },

      requestedAt: {
        type: Date,
        default: null,
      },

      approvedAt: {
        type: Date,
        default: null,
      },

      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      rejectedAt: {
        type: Date,
        default: null,
      },

      rejectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      rejectReason: {
        type: String,
        default: "",
        trim: true,
        maxlength: 500,
      },
    },

    isBanned: {
      type: Boolean,
      default: false,
      index: true,
    },

    bannedAt: {
      type: Date,
      default: null,
    },

    bannedReason: {
      type: String,
      trim: true,
      default: "",
    },
    hesabfa: {
  contactId: {
    type: Number,
    default: null,
    index: true,
  },

  contactCode: {
    type: String,
    default: "",
    trim: true,
    index: true,
  },

  contactTitle: {
    type: String,
    default: "",
    trim: true,
  },

  lastSyncAt: {
    type: Date,
    default: null,
  },

  syncStatus: {
    type: String,
    enum: ["pending", "synced", "failed"],
    default: "pending",
    index: true,
  },

  syncError: {
    type: String,
    default: "",
    trim: true,
  },
},


    refreshTokens: [refreshTokenSchema],

    comments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ProductComment",
      },
    ],

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User =
  mongoose.models.User || mongoose.model("User", userSchema);

export default User;
