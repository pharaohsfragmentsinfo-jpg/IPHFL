import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Member subdocument schema
const memberSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email address"],
    },

    grade: {
      type: Number,
      required: [true, "Grade is required"],
      enum: [9, 10, 11, 12],
    },

    participatedBefore: {
      type: Boolean,
      required: [true, "Participation status is required"],
    },

    role: {
      type: String,
      enum: ["team_leader", "member"],
      required: true,
    },
  },
  { _id: true },
);

// Team schema
const teamSchema = new mongoose.Schema(
  {
    teamName: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    password: {
      type: String,
      required: [true, "Team password is required"],
      minlength: 8,
      select: false,
    },

    members: {
      type: [memberSchema],
      required: true,

      validate: [
        {
          validator: (members) => members.length >= 2 && members.length <= 5,
          message: "A team must have between 2 and 5 members",
        },
        {
          validator: (members) =>
            members.filter((member) => member.role === "team_leader").length ===
            1,
          message: "A team must have exactly one team leader",
        },
        {
          validator: (members) => {
            const emails = members.map((member) =>
              member.email.trim().toLowerCase(),
            );

            return new Set(emails).size === emails.length;
          },
          message: "Member emails must be unique",
        },
      ],
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

// Hash password before saving
teamSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
});

// Compare passwords
teamSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Ensure email uniqueness across all teams
teamSchema.index(
  { "members.email": 1 },
  {
    unique: true,
    name: "unique_member_email",
  },
);

const Team = mongoose.model("Team", teamSchema);

export default Team;
