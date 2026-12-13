import { useState } from "react";
import { useLang, t } from "../context/LanguageContext";
import AuthInput from "../components/AuthInput";
import AuthButton from "../components/AuthButton";

const MIN_MEMBERS = 2;
const MAX_MEMBERS = 5;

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

export default function TeamRegistration({ onRegister }) {
  const { lang } = useLang();

  const translate = (en, ar) => t(en, ar, lang);

  // Steps
  const [step, setStep] = useState(1);

  // Team information
  const [teamName, setTeamName] = useState("");
  const [teamPassword, setTeamPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [membersCount, setMembersCount] = useState(2);

  // Members
  const [members, setMembers] = useState([
    createEmptyMember(),
    createEmptyMember(),
  ]);

  // Form states
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Update team members count
  const updateMemberCount = (count) => {
    const newCount = Number(count);

    setMembersCount(newCount);

    setMembers((prev) => {
      if (newCount > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: newCount - prev.length }, createEmptyMember),
        ];
      }

      return prev.slice(0, newCount);
    });
  };

  // Update individual member
  const updateMember = (index, field, value) => {
    setMembers((prev) =>
      prev.map((member, i) =>
        i === index ? { ...member, [field]: value } : member,
      ),
    );

    setErrors((prev) => ({
      ...prev,
      [`${index}.${field}`]: "",
    }));
  };

  // Validate team information
  const validateTeamInfo = () => {
    const newErrors = {};

    if (!teamName.trim()) {
      newErrors.teamName = translate(
        "Please enter your team name.",
        "يرجى إدخال اسم الفريق.",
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

  // Validate members information
  const validateMembers = () => {
    const newErrors = {};
    const emailList = [];

    members.forEach((member, index) => {
      const setFieldError = (field, en, ar) => {
        newErrors[`${index}.${field}`] = translate(en, ar);
      };

      if (!member.fullName.trim()) {
        setFieldError(
          "fullName",
          "Full name is required.",
          "الاسم بالكامل مطلوب.",
        );
      }

      if (!member.email.trim()) {
        setFieldError(
          "email",
          "Email is required.",
          "البريد الإلكتروني مطلوب.",
        );
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email.trim())) {
        setFieldError(
          "email",
          "Please enter a valid email.",
          "يرجى إدخال بريد إلكتروني صحيح.",
        );
      }

      if (!member.grade) {
        setFieldError(
          "grade",
          "Please select a grade.",
          "يرجى اختيار الصف الدراسي.",
        );
      }

      if (member.participatedBefore === null) {
        setFieldError(
          "participatedBefore",
          "Please select an option.",
          "يرجى اختيار إجابة.",
        );
      }

      const normalizedEmail = member.email.trim().toLowerCase();

      if (normalizedEmail) {
        if (emailList.includes(normalizedEmail)) {
          setFieldError(
            "email",
            "This email is already used by another member.",
            "هذا البريد الإلكتروني مستخدم بالفعل.",
          );
        } else {
          emailList.push(normalizedEmail);
        }
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Go to members step
  const handleNext = () => {
    if (!validateTeamInfo()) return;

    setErrors({});
    setStep(2);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Go back to team information
  const handleBack = () => {
    setErrors({});
    setStep(1);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Submit registration
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateMembers()) return;

    if (typeof onRegister !== "function") {
      setErrors({
        submit: translate(
          "Registration service is not connected yet.",
          "خدمة تسجيل الفرق غير متصلة حاليًا.",
        ),
      });
      return;
    }

    setLoading(true);
    setErrors({});

    const payload = {
      teamName: teamName.trim(),
      teamPassword,
      membersCount,

      members: members.map((member, index) => ({
        fullName: member.fullName.trim(),
        email: member.email.trim().toLowerCase(),
        grade: member.grade,
        participatedBefore: member.participatedBefore,
        role: index === 0 ? "team_leader" : "member",
      })),
    };

    try {
      const result = await onRegister(payload);

      if (!result || result.success === false) {
        setErrors({
          submit:
            result?.error ||
            translate(
              "Registration failed. Please try again.",
              "فشل تسجيل الفريق. يرجى المحاولة مرة أخرى.",
            ),
        });
      } else {
        setSuccess(true);

        // Clear sensitive information
        setTeamPassword("");
        setConfirmPassword("");
      }
    } catch (error) {
      setErrors({
        submit: translate(
          "Something went wrong. Please try again.",
          "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
        ),
      });
    } finally {
      setLoading(false);
    }
  };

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
          <div
            className="pyramid-nav-logo"
            style={{
              margin: "0 auto 1rem",
              transform: "scale(1.5)",
            }}
          >
            <div className="pyramid-main" />
            <div className="pyramid-small-left" />
            <div className="pyramid-small-right" />
          </div>

          <h2
            className="card-title"
            style={{
              marginBottom: "0.5rem",
            }}
          >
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

        {/* Progress Indicator */}
        {!success && (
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
                  color:
                    step === 1 ? "var(--text-primary)" : "var(--text-muted)",
                  fontWeight: step === 1 ? "700" : "400",
                }}
              >
                {translate("Team Information", "بيانات الفريق")}
              </span>

              <span
                style={{
                  color:
                    step === 2 ? "var(--text-primary)" : "var(--text-muted)",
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
        )}

        {/* Success Screen */}
        {success ? (
          <div
            style={{
              textAlign: "center",
              padding: "1.5rem 0",
            }}
          >
            <div
              style={{
                fontSize: "3rem",
                marginBottom: "1rem",
              }}
            >
              ✅
            </div>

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
                "Your team registration has been submitted successfully.",
                "تم إرسال بيانات تسجيل فريقك بنجاح.",
              )}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* STEP 1: TEAM INFORMATION */}
            {step === 1 && (
              <div>
                {/* Team Name */}
                <div style={{ marginBottom: "1.2rem" }}>
                  <AuthInput
                    id="teamName"
                    label={translate("Team Name", "اسم الفريق")}
                    type="text"
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      setErrors((prev) => ({
                        ...prev,
                        teamName: "",
                      }));
                    }}
                    placeholder={translate(
                      "Enter your team name",
                      "أدخل اسم الفريق",
                    )}
                    error={errors.teamName}
                    required
                  />
                </div>

                {/* Team Password */}
                <div style={{ marginBottom: "1.2rem" }}>
                  <AuthInput
                    id="teamPassword"
                    label={translate("Team Password", "كلمة مرور الفريق")}
                    type="password"
                    value={teamPassword}
                    onChange={(e) => {
                      setTeamPassword(e.target.value);
                      setErrors((prev) => ({
                        ...prev,
                        teamPassword: "",
                      }));
                    }}
                    placeholder={translate(
                      "Create a team password",
                      "أنشئ كلمة مرور للفريق",
                    )}
                    error={errors.teamPassword}
                    required
                  />
                </div>

                {/* Confirm Password */}
                <div style={{ marginBottom: "1.5rem" }}>
                  <AuthInput
                    id="confirmPassword"
                    label={translate(
                      "Confirm Team Password",
                      "تأكيد كلمة مرور الفريق",
                    )}
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: "",
                      }));
                    }}
                    placeholder={translate(
                      "Re-enter team password",
                      "أعد إدخال كلمة مرور الفريق",
                    )}
                    error={errors.confirmPassword}
                    required
                  />
                </div>

                {/* Members Count */}
                <div style={{ marginBottom: "1rem" }}>
                  <label style={labelStyle}>
                    {translate("Number of Team Members", "عدد أعضاء الفريق")}
                  </label>

                  <select
                    value={membersCount}
                    onChange={(e) => updateMemberCount(e.target.value)}
                    style={inputStyle}
                  >
                    {[2, 3, 4, 5].map((count) => (
                      <option
                        key={count}
                        value={count}
                        style={{
                          background: "#222",
                          color: "#fff",
                        }}
                      >
                        {count} {translate("Members", "أعضاء")}
                      </option>
                    ))}
                  </select>

                  {errors.membersCount && (
                    <p
                      style={{
                        color: "#e74c3c",
                        fontSize: "0.8rem",
                        marginTop: "0.4rem",
                      }}
                    >
                      {errors.membersCount}
                    </p>
                  )}
                </div>

                {/* Information */}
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
            )}

            {/* STEP 2: TEAM MEMBERS */}
            {step === 2 && (
              <div>
                <div
                  style={{
                    marginBottom: "1.5rem",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "1.05rem",
                      marginBottom: "0.4rem",
                    }}
                  >
                    {translate(
                      "Team Members Information",
                      "بيانات أعضاء الفريق",
                    )}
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

                {members.map((member, index) => {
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
                      {/* Member Header */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "0.5rem",
                          marginBottom: "1.5rem",
                        }}
                      >
                        <h4
                          style={{
                            margin: 0,
                            fontSize: "1rem",
                          }}
                        >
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

                      {/* Full Name */}
                      <div style={{ marginBottom: "1.2rem" }}>
                        <AuthInput
                          id={`member-${index}-name`}
                          label={translate("Full Name", "الاسم بالكامل")}
                          type="text"
                          value={member.fullName}
                          onChange={(e) =>
                            updateMember(index, "fullName", e.target.value)
                          }
                          placeholder={translate(
                            "Enter full name",
                            "أدخل الاسم بالكامل",
                          )}
                          error={errors[`${index}.fullName`]}
                          required
                        />
                      </div>

                      {/* Email */}
                      <div style={{ marginBottom: "1.2rem" }}>
                        <AuthInput
                          id={`member-${index}-email`}
                          label={translate(
                            "Email Address",
                            "البريد الإلكتروني",
                          )}
                          type="email"
                          value={member.email}
                          onChange={(e) =>
                            updateMember(index, "email", e.target.value)
                          }
                          placeholder="example@school.edu"
                          error={errors[`${index}.email`]}
                          required
                        />
                      </div>

                      {/* Grade */}
                      <div style={{ marginBottom: "1.2rem" }}>
                        <label style={labelStyle}>
                          {translate("Grade", "الصف الدراسي")}
                        </label>

                        <select
                          value={member.grade}
                          onChange={(e) =>
                            updateMember(index, "grade", e.target.value)
                          }
                          style={inputStyle}
                        >
                          <option
                            value=""
                            style={{
                              background: "#222",
                              color: "#fff",
                            }}
                          >
                            {translate(
                              "Select your grade",
                              "اختر الصف الدراسي",
                            )}
                          </option>

                          {["9", "10", "11", "12"].map((grade) => (
                            <option
                              key={grade}
                              value={grade}
                              style={{
                                background: "#222",
                                color: "#fff",
                              }}
                            >
                              {translate("Grade", "الصف")} {grade}
                            </option>
                          ))}
                        </select>

                        {errors[`${index}.grade`] && (
                          <p
                            style={{
                              color: "#e74c3c",
                              fontSize: "0.8rem",
                              marginTop: "0.4rem",
                            }}
                          >
                            {errors[`${index}.grade`]}
                          </p>
                        )}
                      </div>

                      {/* Previous Participation */}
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
                                  updateMember(
                                    index,
                                    "participatedBefore",
                                    value,
                                  )
                                }
                              />

                              <span
                                style={{
                                  fontSize: "0.9rem",
                                }}
                              >
                                {value
                                  ? translate("Yes", "نعم")
                                  : translate("No", "لا")}
                              </span>
                            </label>
                          ))}
                        </div>

                        {errors[`${index}.participatedBefore`] && (
                          <p
                            style={{
                              color: "#e74c3c",
                              fontSize: "0.8rem",
                              marginTop: "0.4rem",
                            }}
                          >
                            {errors[`${index}.participatedBefore`]}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Submission Error */}
                {errors.submit && (
                  <div
                    className="inline-error"
                    style={{
                      marginBottom: "1rem",
                    }}
                  >
                    {errors.submit}
                  </div>
                )}

                {/* Back */}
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

                {/* Submit */}
                <AuthButton
                  type="submit"
                  loading={loading}
                  style={{ marginTop: "0.3rem" }}
                >
                  {translate("Submit Registration", "إرسال التسجيل")}
                </AuthButton>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
