import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLang, t } from "../context/LanguageContext";
import { api } from "../api";

export default function ConfirmTeam() {
  const { lang } = useLang();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const response = (params.get("response") || "yes").toLowerCase() === "no" ? "no" : "yes";

  const [state, setState] = useState({ status: "loading", data: null, error: "" });

  useEffect(() => {
    let active = true;
    if (!token) {
      setState({
        status: "error",
        data: null,
        error: t(
          "Missing confirmation token in the link.",
          "رابط التأكيد غير مكتمل.",
          lang,
        ),
      });
      return undefined;
    }

    api
      .post("/teams/confirm", { token, response })
      .then((data) => {
        if (!active) return;
        setState({ status: "done", data, error: "" });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          status: "error",
          data: null,
          error:
            err?.message ||
            t(
              "Could not confirm your team. The link may be invalid or expired.",
              "تعذر تأكيد الفريق. قد يكون الرابط غير صالح أو منتهي الصلاحية.",
              lang,
            ),
        });
      });

    return () => {
      active = false;
    };
  }, [token, response, lang]);

  const isActive = state.data?.status === "active";

  return (
    <div className="auth-page">
      <div className="glass-card auth-card" style={{ textAlign: "center" }}>
        <img src="/img/logo.svg" alt="IPhFL Logo" className="auth-logo-img" />

        {state.status === "loading" && (
          <div style={{ padding: "1.5rem 0" }}>
            <div style={{ fontSize: "2.6rem", marginBottom: "0.8rem" }}>⏳</div>
            <h2 className="card-title">
              {t("Confirming your team...", "جاري تأكيد فريقك...", lang)}
            </h2>
            <p style={{ color: "var(--text-muted)", marginTop: "0.6rem" }}>
              {t(
                "Please wait while we update your team status.",
                "يرجى الانتظار بينما نحدّث حالة فريقك.",
                lang,
              )}
            </p>
          </div>
        )}

        {state.status === "error" && (
          <div style={{ padding: "1.5rem 0" }}>
            <div style={{ fontSize: "2.8rem", marginBottom: "0.8rem" }}>⚠️</div>
            <h2 className="card-title">
              {t("Confirmation Failed", "فشل التأكيد", lang)}
            </h2>
            <p style={{ color: "var(--text-muted)", marginTop: "0.8rem", lineHeight: "1.7" }}>
              {state.error}
            </p>
            <div style={{ marginTop: "1.6rem" }}>
              <Link
                to="/register"
                style={{
                  display: "inline-block",
                  textDecoration: "none",
                  padding: "0.75rem 1.8rem",
                  borderRadius: "10px",
                  border: "1px solid rgba(201,162,39,0.5)",
                  color: "var(--gold, #c9a227)",
                  fontWeight: "700",
                }}
              >
                {t("Back to Registration", "العودة للتسجيل", lang)}
              </Link>
            </div>
          </div>
        )}

        {state.status === "done" && (
          <div style={{ padding: "1.5rem 0" }}>
            <div style={{ fontSize: "3.2rem", marginBottom: "0.8rem" }}>
              {isActive ? "𓂀" : "📜"}
            </div>

            <div
              style={{
                display: "inline-block",
                padding: "0.3rem 0.9rem",
                borderRadius: "999px",
                background: isActive
                  ? "rgba(34, 197, 94, 0.14)"
                  : "rgba(239, 68, 68, 0.14)",
                border: `1px solid ${
                  isActive ? "rgba(34, 197, 94, 0.45)" : "rgba(239, 68, 68, 0.45)"
                }`,
                color: isActive ? "#4ade80" : "#f87171",
                fontSize: "0.8rem",
                fontWeight: "700",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: "1rem",
              }}
            >
              {isActive
                ? t("Status: Active · Competition Assigned", "الحالة: نشط · تم الإلحاق بالمسابقة", lang)
                : t("Status: Attendance Declined", "الحالة: تم الاعتذار عن الحضور", lang)}
            </div>

            <h2 className="card-title">
              {isActive
                ? t("Your Team Is Now Active!", "تم تفعيل فريقك الآن!", lang)
                : t("Attendance Response Recorded", "تم تسجيل ردكم بنجاح", lang)}
            </h2>

            <p
              style={{
                color: "var(--text-muted)",
                marginTop: "0.9rem",
                lineHeight: "1.75",
              }}
            >
              {isActive
                ? t(
                    `Welcome, ${state.data.leaderName || "Champion"}! Team "${state.data.teamName}" has switched from Pending to Active and is now assigned to the IPHFL competition.`,
                    `أهلاً بك يا ${state.data.leaderName || "بطل"}! لقد تحول فريق "${state.data.teamName}" من قيد الانتظار إلى نشط وأصبح ملحقًا بمسابقة IPHFL.`,
                    lang,
                  )
                : t(
                    `Thank you for letting us know. Team "${state.data.teamName}" has been marked as unable to attend this round.`,
                    `شكرًا لإبلاغنا. تم تسجيل فريق "${state.data.teamName}" كغير قادر على حضور هذه الجولة.`,
                    lang,
                  )}
            </p>

            <div style={{ marginTop: "1.8rem" }}>
              <Link
                to={isActive ? "/login" : "/"}
                className="btn-primary"
                style={{
                  display: "inline-block",
                  textDecoration: "none",
                  padding: "0.75rem 1.8rem",
                  borderRadius: "10px",
                  fontWeight: "700",
                }}
              >
                {isActive
                  ? t("Sign In to Competition", "الدخول للمسابقة", lang)
                  : t("Return Home", "العودة للرئيسية", lang)}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
