import { Link } from 'react-router-dom';
import { useLang } from '../context/LanguageContext.jsx';

function T({ en, ar }) {
  const { lang } = useLang();
  return lang === 'ar' ? ar : en;
}

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-pyramids hero-logo-stage" aria-label="IPhFL Logo">
          <div className="hero-clock-glow" aria-hidden="true"></div>
          <img
            src="/img/hero-logo-base.svg"
            alt="International Pharaohs' Fragments League Logo"
            className="hero-logo-img"
          />
          <svg
            className="hero-logo-hands"
            viewBox="175 95 910 635"
            aria-hidden="true"
          >
            <g className="hero-hand hero-hand-hour">
              <polygon points="626.5,240 633,336 620,336" fill="#f5a600" />
            </g>
            <g className="hero-hand hero-hand-minute">
              <polygon points="626.5,198 631.5,336 621.5,336" fill="#FFD700" />
            </g>
            <g className="hero-hand hero-hand-second">
              <line
                x1="626.5"
                y1="354"
                x2="626.5"
                y2="180"
                stroke="#00d4ff"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>
            <circle cx="626.5" cy="336" r="14" fill="#FFD700" />
            <circle cx="626.5" cy="336" r="6" fill="#080c1e" />
          </svg>
        </div>

        <h1 className="hero-title">
          <T
            en="IPhFL- International Pharaohs' Fragments League"
            ar="IPhFL- الدوري الدولي لشظايا الفراعنة"
          />
        </h1>
        <p className="hero-subtitle">
          <T en="An International Science League" ar="دوري علوم دولي" />
        </p>
        <p className="hero-description">
          <T
            en="An international science League organized by students in Egypt, under the supervision of Dr. Mohamed Ali, combining Egyptian adventure narrative with STEM education. Open to middle schoolers, high schoolers, and bachelor's students worldwide: participants solve story-driven challenges in physics in teams of up to three."
            ar="دوري علوم دولي ينظمه طلاب في مصر تحت إشراف الدكتور محمد علي، يجمع بين السرد المصري القديم وتعليم العلوم والتكنولوجيا والهندسة والرياضيات. مفتوح لطلاب المرحلة الإعدادية والثانوية وطلاب البكالوريوس من جميع أنحاء العالم، حيث تتنافس الفرق المؤلفة من ثلاثة أعضاء أو أقل في حل تحديات فيزيائية قصصية شيّقة."
          />
        </p>
        <Link to="/register" className="cta-button">
          <T en="Register Now" ar="سجل الآن" />
        </Link>
      </section>

      <div className="glass-card">
        <h2 className="card-title">
          <T en="About the League" ar="عن الدوري" />
        </h2>
        <div className="card-content">
          <p>
            <T
              en="Pharaohs' Fragments is a unique international science League that blends ancient Egyptian mythology with modern STEM challenges in physics. Open to middle school students, high school students, and bachelor's students from any country, teams will embark on a virtual journey through Egypt, solving story-driven science puzzles to collect the ancient fragments and unlock their power."
              ar="شظايا الفراعنة هو دوري علوم دولي فريد من نوعه يمزج بين الأساطير المصرية القديمة وتحديات العلوم الحديثة في الفيزياء. مفتوح لطلاب المرحلة الإعدادية والثانوية وطلاب البكالوريوس من جميع دول العالم، حيث تنطلق الفرق في رحلة افتراضية عبر مصر الفرعونية لحل الألغاز العلمية القصصية، وجمع الشظايا القديمة وإطلاق قوتها الغامضة."
            />
          </p>
        </div>
      </div>

      <div className="features">
        {[
          {
            en_title: 'Ancient Fragments',
            ar_title: 'الشظايا القديمة',
            en_desc: 'Collect six ancient Egyptian fragments by solving science challenges across physics to unlock their mysterious power.',
            ar_desc: 'اجمع ستة شظايا مصرية قديمة من خلال حل التحديات العلمية في مختلف فروع الفيزياء، وأطلق طاقتها الغامضة المخفية منذ آلاف السنين.',
          },
          {
            en_title: 'Egyptian Adventure',
            ar_title: 'مغامرة مصرية',
            en_desc: 'Embark on a virtual journey through ancient Egypt, solving puzzles in iconic locations.',
            ar_desc: 'انطلق في رحلة افتراضية آسرة عبر أرجاء مصر القديمة، وحلّ الألغاز العلمية في أشهر مواقعها الأثرية الخالدة.',
          },
          {
            en_title: 'International Competition',
            ar_title: 'منافسة دولية',
            en_desc: "Open to all international students: middle school, high school, and bachelor's: from any country worldwide.",
            ar_desc: 'مفتوح لجميع الطلاب حول العالم من المرحلة الإعدادية والثانوية وطلاب البكالوريوس من أي دولة، في منافسة علمية حقيقية على المستوى الدولي.',
          },
        ].map((f, i) => (
          <div className="feature-card" key={i}>
            <h3 className="feature-title">
              <T en={f.en_title} ar={f.ar_title} />
            </h3>
            <p className="feature-description">
              <T en={f.en_desc} ar={f.ar_desc} />
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
