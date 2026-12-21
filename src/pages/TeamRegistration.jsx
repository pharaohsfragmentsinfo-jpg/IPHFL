import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLang, t } from "../context/LanguageContext";
import AuthInput from "../components/AuthInput";
import AuthButton from "../components/AuthButton";

const MIN_MEMBERS = 2;
const MAX_MEMBERS = 5;

const API_URL = import.meta.env.VITE_API_URL;

const createEmptyMember = () => ({
  fullName: "",
  email: "",
  grade: "",
  participatedBefore: null,
});

const inputStyle = {
  width: "100%",
  padding: "0.85rem 1rem",
  borderRadius: "10px",
  border: "1px solid var(--border-color, rgba(255,255,255,0.15))",
  background: "var(--input-bg, rgba(255,255,255,0.05))",
  color: "var(--text-primary)",
  fontSize: "0.95rem",
  outline: "none",
  fontFamily: "inherit",
};

const labelStyle = {
  display: "block",
  marginBottom: "0.55rem",
  fontSize: "0.9rem",
  fontWeight: "600",
  color: "var(--text-primary)",
};

// --------------------------------------------------
// API FUNCTIONS
// --------------------------------------------------

async function registerTeam(payload) {
  if (!API_URL) {
    throw new Error("API_URL_MISSING");
  }

  const response = await fetch(`${API_URL.replace(/\/$/, "")}/teams/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  return {
    ...data,
    status: response.status,
    success: response.ok && data.success === true,
  };
}

// --------------------------------------------------
// ERROR HANDLING FUNCTIONS
// --------------------------------------------------

function normalizeFieldPath(field) {
  if (Array.isArray(field)) {
    return field.join(".");
  }

  return String(field || "");
}

function mapServerErrors(details = []) {
  const mappedErrors = {};

  details.forEach((detail) => {
    const field = normalizeFieldPath(detail.field ?? detail.path);

    const message = detail.message || "Invalid value.";

    // Example: members.0.email
    const memberMatch = field.match(
      /^members\.(\d+)\.(fullName|email|grade|participatedBefore)$/,
    );

    if (memberMatch) {
      const [, index, memberField] = memberMatch;
      mappedErrors[`${index}.${memberField}`] = message;
      return;
    }

    // Team-level validation errors
    if (["teamName", "teamPassword"].includes(field)) {
      mappedErrors[field] = message;
      return;
    }

    // General errors
    mappedErrors.submit = mappedErrors.submit
      ? `${mappedErrors.submit} ${message}`
      : message;
  });

  return mappedErrors;
}

function getServerErrorMessage(result, translate) {
  if (result.status === 409) {
    return translate(
      "One or more member email addresses are already registered.",
      "البريد الإلكتروني لعضو واحد أو أكثر مسجل بالفعل.",
    );
  }

  if (result.status === 429) {
    return translate(
      "Too many registration attempts. Please try again later.",
      "عدد محاولات التسجيل كبير جدًا. يرجى المحاولة لاحقًا.",
    );
  }

  if (result.status >= 500) {
    return translate(
      "A server error occurred. Please try again later.",
      "حدث خطأ في الخادم. يرجى المحاولة مرة أخرى لاحقًا.",
    );
  }

  return translate(
    "Registration failed. Please check your information and try again.",
    "فشل التسجيل. يرجى مراجعة بياناتك والمحاولة مرة أخرى.",
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function TeamRegistration() {
  const { lang } = useLang();
  const navigate = useNavigate();

  const translate = (en, ar) => t(en, ar, lang);

  // ----------------------------
  // Form states
  // ----------------------------

  const [step, setStep] = useState(1);

  const [teamName, setTeamName] = useState("");
  const [teamPassword, setTeamPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [membersCount, setMembersCount] = useState(2);

  const [members, setMembers] = useState([
    createEmptyMember(),
    createEmptyMember(),
  ]);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // ----------------------------
  // Translation helper
  // ----------------------------

  // translate() is used throughout the component
  // to keep all messages bilingual.

  // ----------------------------
  // Navigation after success
  // ----------------------------

  // ----------------------------
  // Scroll helper
  // ----------------------------

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ----------------------------
  // Error helpers
  // ----------------------------

  const clearError = (field) => {
    setErrors((previousErrors) => ({
      ...previousErrors,
      [field]: "",
    }));
  };

  const clearMemberError = (index, field) => {
    clearError(`${index}.${field}`);
  };

  // ----------------------------
  // Update team information
  // ----------------------------

  const updateTeamName = (value) => {
    setTeamName(value);
    clearError("teamName");
  };

  const updateTeamPassword = (value) => {
    setTeamPassword(value);
    clearError("teamPassword");
  };

  const updateConfirmPassword = (value) => {
    setConfirmPassword(value);
    clearError("confirmPassword");
  };

  // ----------------------------
  // Update members count
  // ----------------------------

  const updateMemberCount = (count) => {
    const newCount = Number(count);

    if (newCount < MIN_MEMBERS || newCount > MAX_MEMBERS) {
      return;
    }

    setMembersCount(newCount);

    setMembers((previousMembers) => {
      if (newCount > previousMembers.length) {
        const additionalMembers = Array.from(
          { length: newCount - previousMembers.length },
          createEmptyMember,
        );

        return [...previousMembers, ...additionalMembers];
      }

      return previousMembers.slice(0, newCount);
    });

    clearError("membersCount");
  };

  // ----------------------------
  // Update individual member
  // ----------------------------

  const updateMember = (index, field, value) => {
    setMembers((previousMembers) =>
      previousMembers.map((member, memberIndex) =>
        memberIndex === index ? { ...member, [field]: value } : member,
      ),
    );

    clearMemberError(index, field);
  };

  // --------------------------------------------------
  // VALIDATION FUNCTIONS
  // --------------------------------------------------

  const validateTeamInfo = () => {
    const newErrors = {};

    if (!teamName.trim()) {
      newErrors.teamName = translate(
        "Please enter your team name.",
        "يرجى إدخال اسم الفريق.",
      );
    } else if (teamName.trim().length < 2) {
      newErrors.teamName = translate(
        "Team name must contain at least 2 characters.",
        "يجب ألا يقل اسم الفريق عن حرفين.",
      );
    }

    if (membersCount < MIN_MEMBERS || membersCount > MAX_MEMBERS) {
      newErrors.membersCount = translate(
        "The team must have 2 to 5 members.",
        "يجب أن يتكون الفريق من 2 إلى 5 أعضاء.",
      );
    }

    if (!teamPassword) {
      newErrors.teamPassword = translate(
        "Team password is required.",
        "كلمة مرور الفريق مطلوبة.",
      );
    } else if (teamPassword.length < 8) {
      newErrors.teamPassword = translate(
        "Password must be at least 8 characters.",
        "يجب ألا تقل كلمة المرور عن 8 أحرف.",
      );
    } else if (new TextEncoder().encode(teamPassword).length > 72) {
      newErrors.teamPassword = translate(
        "Password is too long.",
        "كلمة المرور طويلة جدًا.",
      );
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = translate(
        "Please confirm the team password.",
        "يرجى تأكيد كلمة مرور الفريق.",
      );
    } else if (teamPassword !== confirmPassword) {
      newErrors.confirmPassword = translate(
        "Passwords do not match.",
        "كلمتا المرور غير متطابقتين.",
      );
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const validateMembers = () => {
    const newErrors = {};
    const emailList = new Set();

    members.forEach((member, index) => {
      const setFieldError = (field, en, ar) => {
        newErrors[`${index}.${field}`] = translate(en, ar);
      };

      const fullName = member.fullName.trim();
      const email = member.email.trim().toLowerCase();

      if (!fullName) {
        setFieldError(
          "fullName",
          "Full name is required.",
          "الاسم بالكامل مطلوب.",
        );
      } else if (fullName.length < 2 || fullName.length > 100) {
        setFieldError(
          "fullName",
          "Name must be between 2 and 100 characters.",
          "يجب أن يكون الاسم بين حرفين و100 حرف.",
        );
      }

      if (!email) {
        setFieldError(
          "email",
          "Email is required.",
          "البريد الإلكتروني مطلوب.",
        );
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(
          "email",
          "Please enter a valid email.",
          "يرجى إدخال بريد إلكتروني صحيح.",
        );
      } else if (email.length > 254) {
        setFieldError(
          "email",
          "Email address is too long.",
          "البريد الإلكتروني طويل جدًا.",
        );
      }

      if (!member.grade) {
        setFieldError(
          "grade",
          "Please select a grade.",
          "يرجى اختيار الصف الدراسي.",
        );
      } else if (!["9", "10", "11", "12"].includes(member.grade)) {
        setFieldError(
          "grade",
          "Please select a valid grade.",
          "يرجى اختيار صف دراسي صحيح.",
        );
      }

      if (member.participatedBefore === null) {
        setFieldError(
          "participatedBefore",
          "Please select an option.",
          "يرجى اختيار إجابة.",
        );
      }

      if (email) {
        if (emailList.has(email)) {
          setFieldError(
            "email",
            "This email is already used by another member.",
            "هذا البريد الإلكتروني مستخدم بالفعل لعضو آخر.",
          );
        }

        emailList.add(email);
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // --------------------------------------------------
  // STEP NAVIGATION FUNCTIONS
  // --------------------------------------------------

  const handleNext = () => {
    if (!validateTeamInfo()) return;

    setErrors({});
    setStep(2);
    scrollToTop();
  };

  const handleBack = () => {
    setErrors({});
    setStep(1);
    scrollToTop();
  };

  // --------------------------------------------------
  // REGISTRATION PAYLOAD
  // --------------------------------------------------

  const createRegistrationPayload = () => ({
    teamName: teamName.trim(),
    teamPassword,

    members: members.map((member) => ({
      fullName: member.fullName.trim(),
      email: member.email.trim().toLowerCase(),
      grade: member.grade,
      participatedBefore: member.participatedBefore,
    })),
  });

  // --------------------------------------------------
  // SUBMISSION ERROR HANDLER
  // --------------------------------------------------

  const handleSubmissionError = (result) => {
    if (result.status === 400 && Array.isArray(result.details)) {
      const serverErrors = mapServerErrors(result.details);

      setErrors(
        Object.keys(serverErrors).length > 0
          ? serverErrors
          : {
              submit: getServerErrorMessage(result, translate),
            },
      );

      return;
    }

    setErrors({
      submit: getServerErrorMessage(result, translate),
    });
  };

  // --------------------------------------------------
  // SUBMIT REGISTRATION
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (!validateMembers()) return;

    setLoading(true);
    setErrors({});

    const payload = createRegistrationPayload();

    try {
      const result = await registerTeam(payload);

      if (!result.success) {
        handleSubmissionError(result);
        return;
      }

      // Registration succeeded.
      setEmailSent(result.emailSent === true);
      setSuccess(true);

      // Clear sensitive information.
      setTeamPassword("");
      setConfirmPassword("");

      scrollToTop();
    } catch (error) {
      console.error("Team registration error:", error);

      let message;

      if (error.message === "API_URL_MISSING") {
        message = translate(
          "The API URL is not configured. Please contact the organizers.",
          "عنوان الـ API غير مُعدّ. يرجى التواصل مع المنظمين.",
        );
      } else {
        message = translate(
          "Unable to connect to the server. Please check your connection and try again.",
          "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.",
        );
      }

      setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // SUCCESS SCREEN
  // --------------------------------------------------

  // --------------------------------------------------
  // SUCCESS SCREEN
  // --------------------------------------------------

  const renderSuccessScreen = () => (
    <div
      style={{
        textAlign: "center",
        padding: "1.5rem 0",
      }}
    >
      {/* Success Icon */}
      <div
        style={{
          fontSize: "3.5rem",
          marginBottom: "1rem",
        }}
      >
        ✅
      </div>

      {/* Success Title */}
      <h3 className="card-title">
        {translate("Registration Successful!", "تم تسجيل الفريق بنجاح!")}
      </h3>

      <p
        style={{
          color: "var(--text-muted)",
          marginTop: "0.8rem",
          lineHeight: "1.7",
        }}
      >
        {translate(
          "Your team has been successfully registered for the competition.",
          "تم تسجيل فريقك بنجاح في المسابقة.",
        )}
      </p>

      {/* Email Notification */}
      <div
        style={{
          marginTop: "1.5rem",
          padding: "1.2rem",
          borderRadius: "12px",
          background: emailSent
            ? "rgba(46,204,113,0.08)"
            : "rgba(241,196,15,0.08)",
          border: emailSent
            ? "1px solid rgba(46,204,113,0.25)"
            : "1px solid rgba(241,196,15,0.25)",
          textAlign: "left",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            marginBottom: "0.7rem",
          }}
        >
          <span style={{ fontSize: "1.3rem" }}>{emailSent ? "📧" : "⚠️"}</span>

          <strong style={{ color: "var(--text-primary)" }}>
            {emailSent
              ? translate("Confirmation Emails Sent", "تم إرسال رسائل التأكيد")
              : translate("Email Delivery Notice", "تنبيه بخصوص رسائل التأكيد")}
          </strong>
        </div>

        <p
          style={{
            margin: 0,
            lineHeight: "1.8",
            fontSize: "0.9rem",
            color: "var(--text-primary)",
          }}
        >
          {emailSent
            ? translate(
                "We have sent an email to each team member asking them to confirm their participation in the competition. Please ask all members to check their inboxes and spam folders.",
                "لقد أرسلنا رسالة إلى البريد الإلكتروني لكل عضو في الفريق، نطلب منه فيها تأكيد مشاركته معنا في المسابقة. يرجى من جميع الأعضاء مراجعة البريد الوارد ومجلد الرسائل غير المرغوب فيها.",
              )
            : translate(
                "Your registration was saved successfully, but some confirmation emails could not be delivered. Please contact the organizers for assistance.",
                "تم حفظ تسجيل فريقك بنجاح، ولكن تعذر إرسال بعض رسائل التأكيد. يرجى التواصل مع المنظمين للمساعدة.",
              )}
        </p>
      </div>
      {/* Skip Button */}
      <button
        type="button"
        onClick={() => navigate("/")}
        style={{
          width: "100%",
          padding: "0.9rem 1.2rem",
          borderRadius: "10px",
          border: "none",
          background: "var(--primary, #8b5cf6)",
          color: "#fff",
          fontSize: "0.95rem",
          fontWeight: "700",
          cursor: "pointer",
          fontFamily: "inherit",
          transition: "opacity 0.2s ease",
        }}
      >
        {translate("Skip to Homepage →", "تخطي إلى الصفحة الرئيسية ←")}
      </button>
    </div>
  );

  // --------------------------------------------------
  // TEAM INFORMATION STEP
  // --------------------------------------------------

  const renderTeamInfoStep = () => (
    <div>
      <div style={{ marginBottom: "1.2rem" }}>
        <AuthInput
          id="teamName"
          label={translate("Team Name", "اسم الفريق")}
          type="text"
          value={teamName}
          onChange={(event) => updateTeamName(event.target.value)}
          placeholder={translate("Enter your team name", "أدخل اسم الفريق")}
          error={errors.teamName}
          required
        />
      </div>

      <div style={{ marginBottom: "1.2rem" }}>
        <AuthInput
          id="teamPassword"
          label={translate("Team Password", "كلمة مرور الفريق")}
          type="password"
          value={teamPassword}
          onChange={(event) => updateTeamPassword(event.target.value)}
          placeholder={translate(
            "Create a team password",
            "أنشئ كلمة مرور للفريق",
          )}
          error={errors.teamPassword}
          required
        />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <AuthInput
          id="confirmPassword"
          label={translate("Confirm Team Password", "تأكيد كلمة مرور الفريق")}
          type="password"
          value={confirmPassword}
          onChange={(event) => updateConfirmPassword(event.target.value)}
          placeholder={translate(
            "Re-enter your team password",
            "أعد إدخال كلمة مرور الفريق",
          )}
          error={errors.confirmPassword}
          required
        />
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label style={labelStyle}>
          {translate("Number of Team Members", "عدد أعضاء الفريق")}
        </label>

        <select
          value={membersCount}
          onChange={(event) => updateMemberCount(event.target.value)}
          style={inputStyle}
        >
          {[2, 3, 4, 5].map((count) => (
            <option
              key={count}
              value={count}
              style={{ background: "#222", color: "#fff" }}
            >
              {count} {translate("Members", "أعضاء")}
            </option>
          ))}
        </select>

        {errors.membersCount && (
          <p className="inline-error">{errors.membersCount}</p>
        )}
      </div>

      <div
        style={{
          padding: "1rem",
          borderRadius: "10px",
          background: "rgba(139,92,246,0.08)",
          border: "1px solid rgba(139,92,246,0.2)",
          marginTop: "1.5rem",
        }}
      >
        <p
          style={{
            fontSize: "0.85rem",
            color: "var(--text-muted)",
            lineHeight: "1.6",
            margin: 0,
          }}
        >
          👥{" "}
          {translate(
            `Your team will consist of ${membersCount} members, including one team leader.`,
            `سيتكون فريقك من ${membersCount} أعضاء، من بينهم قائد واحد للفريق.`,
          )}
        </p>
      </div>

      <AuthButton
        type="button"
        onClick={handleNext}
        style={{ marginTop: "1.5rem" }}
      >
        {translate("Continue", "التالي")} →
      </AuthButton>
    </div>
  );

  // --------------------------------------------------
  // SINGLE MEMBER FORM
  // --------------------------------------------------

  const renderMember = (member, index) => {
    const isLeader = index === 0;

    return (
      <div
        key={index}
        style={{
          padding: "1.2rem",
          borderRadius: "12px",
          border: isLeader
            ? "1px solid rgba(46,204,113,0.4)"
            : "1px solid rgba(255,255,255,0.12)",
          background: isLeader
            ? "rgba(46,204,113,0.04)"
            : "rgba(255,255,255,0.02)",
          marginBottom: "1.5rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            marginBottom: "1.5rem",
          }}
        >
          <h4 style={{ margin: 0, fontSize: "1rem" }}>
            {translate("Member", "العضو")} {index + 1}
          </h4>

          {isLeader && (
            <span
              style={{
                background: "rgba(46,204,113,0.12)",
                color: "#2ecc71",
                border: "1px solid rgba(46,204,113,0.3)",
                padding: "0.35rem 0.7rem",
                borderRadius: "20px",
                fontSize: "0.72rem",
                fontWeight: "700",
                whiteSpace: "nowrap",
              }}
            >
              ★ {translate("TEAM LEADER", "قائد الفريق")}
            </span>
          )}
        </div>

        <div style={{ marginBottom: "1.2rem" }}>
          <AuthInput
            id={`member-${index}-name`}
            label={translate("Full Name", "الاسم بالكامل")}
            type="text"
            value={member.fullName}
            onChange={(event) =>
              updateMember(index, "fullName", event.target.value)
            }
            placeholder={translate("Enter full name", "أدخل الاسم بالكامل")}
            error={errors[`${index}.fullName`]}
            required
          />
        </div>

        <div style={{ marginBottom: "1.2rem" }}>
          <AuthInput
            id={`member-${index}-email`}
            label={translate("Email Address", "البريد الإلكتروني")}
            type="email"
            value={member.email}
            onChange={(event) =>
              updateMember(index, "email", event.target.value)
            }
            placeholder="example@school.edu"
            error={errors[`${index}.email`]}
            required
          />
        </div>

        <div style={{ marginBottom: "1.2rem" }}>
          <label style={labelStyle}>{translate("Grade", "الصف الدراسي")}</label>

          <select
            value={member.grade}
            onChange={(event) =>
              updateMember(index, "grade", event.target.value)
            }
            style={inputStyle}
          >
            <option value="" style={{ background: "#222", color: "#fff" }}>
              {translate("Select your grade", "اختر الصف الدراسي")}
            </option>

            {["9", "10", "11", "12"].map((grade) => (
              <option
                key={grade}
                value={grade}
                style={{ background: "#222", color: "#fff" }}
              >
                {translate("Grade", "الصف")} {grade}
              </option>
            ))}
          </select>

          {errors[`${index}.grade`] && (
            <p className="inline-error">{errors[`${index}.grade`]}</p>
          )}
        </div>

        <div>
          <label style={labelStyle}>
            {translate(
              "Have you participated in this competition before?",
              "هل سبق لك المشاركة في هذه المسابقة؟",
            )}
          </label>

          <div
            style={{
              display: "flex",
              gap: "1rem",
              marginTop: "0.8rem",
            }}
          >
            {[true, false].map((value) => (
              <label
                key={String(value)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  cursor: "pointer",
                  padding: "0.7rem 1rem",
                  borderRadius: "8px",
                  border: `1px solid ${
                    member.participatedBefore === value
                      ? "var(--primary, #8b5cf6)"
                      : "rgba(255,255,255,0.15)"
                  }`,
                  background:
                    member.participatedBefore === value
                      ? "rgba(139,92,246,0.1)"
                      : "transparent",
                  flex: 1,
                }}
              >
                <input
                  type="radio"
                  name={`participation-${index}`}
                  checked={member.participatedBefore === value}
                  onChange={() =>
                    updateMember(index, "participatedBefore", value)
                  }
                />

                <span style={{ fontSize: "0.9rem" }}>
                  {value ? translate("Yes", "نعم") : translate("No", "لا")}
                </span>
              </label>
            ))}
          </div>

          {errors[`${index}.participatedBefore`] && (
            <p className="inline-error">
              {errors[`${index}.participatedBefore`]}
            </p>
          )}
        </div>
      </div>
    );
  };

  // --------------------------------------------------
  // TEAM MEMBERS STEP
  // --------------------------------------------------

  const renderMembersStep = () => (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h3
          style={{
            fontSize: "1.05rem",
            marginBottom: "0.4rem",
          }}
        >
          {translate("Team Members Information", "بيانات أعضاء الفريق")}
        </h3>

        <p
          style={{
            fontSize: "0.85rem",
            color: "var(--text-muted)",
            lineHeight: "1.5",
          }}
        >
          {translate(
            "Please provide accurate information for all team members.",
            "يرجى إدخال البيانات الصحيحة لجميع أعضاء الفريق.",
          )}
        </p>
      </div>

      {members.map((member, index) => renderMember(member, index))}

      {errors.submit && (
        <div className="inline-error" style={{ marginBottom: "1rem" }}>
          {errors.submit}
        </div>
      )}

      <button
        type="button"
        onClick={handleBack}
        disabled={loading}
        style={{
          ...inputStyle,
          cursor: loading ? "not-allowed" : "pointer",
          marginBottom: "1rem",
          background: "rgba(255,255,255,0.05)",
        }}
      >
        ← {translate("Back", "السابق")}
      </button>

      <AuthButton
        type="submit"
        loading={loading}
        style={{ marginTop: "0.3rem" }}
      >
        {translate("Submit Registration", "إرسال التسجيل")}
      </AuthButton>
    </div>
  );

  // --------------------------------------------------
  // PROGRESS INDICATOR
  // --------------------------------------------------

  const renderProgress = () => (
    <div style={{ marginBottom: "2rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "0.7rem",
          fontSize: "0.85rem",
        }}
      >
        <span
          style={{
            color: step === 1 ? "var(--text-primary)" : "var(--text-muted)",
            fontWeight: step === 1 ? "700" : "400",
          }}
        >
          {translate("Team Information", "بيانات الفريق")}
        </span>

        <span
          style={{
            color: step === 2 ? "var(--text-primary)" : "var(--text-muted)",
            fontWeight: step === 2 ? "700" : "400",
          }}
        >
          {translate("Team Members", "أعضاء الفريق")}
        </span>
      </div>

      <div
        style={{
          height: "6px",
          background: "rgba(255,255,255,0.1)",
          borderRadius: "20px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: step === 1 ? "50%" : "100%",
            height: "100%",
            background: "var(--primary, #8b5cf6)",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <p
        style={{
          textAlign: "center",
          color: "var(--text-muted)",
          fontSize: "0.8rem",
          marginTop: "0.6rem",
        }}
      >
        {translate("Step", "الخطوة")} {step} / 2
      </p>
    </div>
  );

  // --------------------------------------------------
  // MAIN JSX
  // --------------------------------------------------

  return (
    <div className="auth-page">
      <div className="glass-card auth-card">
        {/* Header */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "2rem",
          }}
        >
          <img src="/img/logo.svg" alt="IPhFL Logo" className="auth-logo-img" />

          <h2 className="card-title" style={{ marginBottom: "0.5rem" }}>
            {translate("Team Registration", "تسجيل فريق جديد")}
          </h2>

          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.9rem",
            }}
          >
            {translate(
              "Register your team and get ready for the competition.",
              "سجل فريقك واستعد للمسابقة.",
            )}
          </p>
        </div>

        {!success && renderProgress()}

        {success ? (
          renderSuccessScreen()
        ) : (
          <form onSubmit={handleSubmit}>
            {step === 1 ? renderTeamInfoStep() : renderMembersStep()}
          </form>
        )}
      </div>
    </div>
  );
}
