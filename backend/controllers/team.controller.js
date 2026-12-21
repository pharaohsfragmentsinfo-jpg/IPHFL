import Team from "../models/team.model.js";
import { teamRegistrationValidation } from "../validators/team.validation.js";

export const registerTeam = async (req, res, next) => {
  try {
    // 1. Validate incoming data
    const validation = teamRegistrationValidation.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: "VALIDATION_ERROR",
        details: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // 2. Extract only validated data
    const { teamName, teamPassword, members } = validation.data;

    // 3. Assign roles on the server
    const sanitizedMembers = members.map((member, index) => ({
      fullName: member.fullName,
      email: member.email,
      grade: Number(member.grade),
      participatedBefore: member.participatedBefore,
      role: index === 0 ? "team_leader" : "member",
    }));

    // 4. Create the team
    // The Mongoose pre-save hook hashes the password.
    const team = await Team.create({
      teamName,
      password: teamPassword,
      members: sanitizedMembers,
    });

    // 5. Return only safe information
    return res.status(201).json({
      success: true,
      message: "Team registered successfully",
      team: {
        id: team._id,
        teamName: team.teamName,
        membersCount: team.members.length,
        status: team.status,
        createdAt: team.createdAt,
      },
    });
  } catch (error) {
    // 6. Handle duplicate member emails
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: "EMAIL_ALREADY_REGISTERED",
        message: "One or more member emails are already registered.",
      });
    }

    // Let the global error middleware handle other errors.
    next(error);
  }
};
