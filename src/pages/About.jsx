import { useState } from 'react';
import { api } from '../api.js';
import { showToast } from '../components/Toast.jsx';
import { useLang } from '../context/LanguageContext.jsx';

function T({ en, ar }) {
  const { lang } = useLang();
  return lang === 'ar' ? ar : en;
}

/* ------------------------------------------------------------------ */
/*  DATA — edit this section only                                      */
/* ------------------------------------------------------------------ */

const SUPERVISOR = {
  photo: '/img/dr-mohamed-ali.png',
  alt: 'Dr. Mohamed Ali',
  role: { en: 'Academic Supervision', ar: 'إشراف أكاديمي' },
  name: { en: 'Dr. Mohamed Ali', ar: 'د. محمد علي' },
  desc: {
    en: 'Mechanical Engineering, AUC',
    ar: 'هندسة ميكانيكية، الجامعة الأمريكية بالقاهرة',
  },
};

// Three organizers — replace the placeholder text and photo paths.
const TEAM_MEMBERS = [
  {
    photo: '/img/member-1.png',
    role: { en: 'Role / Position', ar: 'المنصب' },
    name: { en: 'Member Name 1', ar: 'اسم العضو ١' },
    desc: { en: 'Short description', ar: 'وصف مختصر' },
  },
  {
    photo: '/img/member-2.png',
    role: { en: 'Role / Position', ar: 'المنصب' },
    name: { en: 'Member Name 2', ar: 'اسم العضو ٢' },
    desc: { en: 'Short description', ar: 'وصف مختصر' },
  },
  {
    photo: '/img/member-3.png',
    role: { en: 'Role / Position', ar: 'المنصب' },
    name: { en: 'Member Name 3', ar: 'اسم العضو ٣' },
    desc: { en: 'Short description', ar: 'وصف مختصر' },
  },
];

const LAST_SEASON = {
  label: { en: 'Season 1', ar: 'الموسم الأول' }, // e.g. "Season 2025"
  summary: {
    en: 'A short summary of how last season went goes here.',
    ar: 'ملخص قصير عن الموسم الماضي يُكتب هنا.',
  },
  // Headline numbers
  stats: [
    { value: '—', label: { en: 'Teams', ar: 'فريق' } },
    { value: '—', label: { en: 'Countries', ar: 'دولة' } },
    { value: '—', label: { en: 'Participants', ar: 'مشارك' } },
    { value: '—', label: { en: 'Rounds', ar: 'جولات' } },
  ],
  // Best three teams, in order: 1st, 2nd, 3rd
  topThree: [
    { team: 'Team Name', country: 'Country', members: ['Member 1', 'Member 2', 'Member 3'], score: '—' },
    { team: 'Team Name', country: 'Country', members: ['Member 1', 'Member 2', 'Member 3'], score: '—' },
    { team: 'Team Name', country: 'Country', members: ['Member 1', 'Member 2', 'Member 3'], score: '—' },
  ],
};

/* ------------------------------------------------------------------ */
/*  Small building blocks                                              */
/* ------------------------------------------------------------------ */

function Avatar({ src, alt }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        aria-hidden="true"
        style={{
          width: 90,
          height: 90,
          borderRadius: '50%',
          margin: '0 auto 0.75rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
          background: 'rgba(255,255,255,0.08)',
        }}
      >
        👤
      </div>
    );
  }
  return <img src={src} alt={alt} className="team-member-avatar" onError={() => setFailed(true)} />;
}

function MemberCard({ photo, alt, role, name, desc }) {
  return (
    <div className="team-member-card">
      <Avatar src={photo} alt={alt} />
      <div className="team-member-role"><T {...role} /></div>
      <div className="team-member-name"><T {...name} /></div>
      <div className="team-member-desc"><T {...desc} /></div>
    </div>
  );
}

const MEDALS = ['🥇', '🥈', '🥉'];

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function Organizers() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const { lang } = useLang();

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/contact', form);
      showToast('✅ ' + (lang === 'ar' ? 'تم إرسال رسالتك!' : 'Message sent! We\'ll get back to you soon.'));
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      console.error(err);
      showToast('⚠️ ' + (lang === 'ar' ? 'فشل الإرسال. يرجى مراسلتنا مباشرة.' : 'Failed to send. Please email us directly.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* ---------- About the League ---------- */}
      <div className="glass-card">
        <h2 className="card-title">
          <T en="About Pharaohs' Fragments" ar="عن شظايا الفراعنة" />
        </h2>
        <div className="card-content">
          <p>
            <T
              en="Pharaohs' Fragments is an innovative international science League created and organized by students in Egypt. Open to middle school students, high school students, and bachelor's degree students from around the world, our mission is to make STEM education engaging and accessible by combining physics with the rich narrative of ancient Egyptian adventure."
              ar="شظايا الفراعنة هو دوري علوم دولي مبتكر أنشأه ونظمه طلاب في مصر. يستهدف الدوري طلاب المرحلة الإعدادية والثانوية وطلاب البكالوريوس من جميع أنحاء العالم، وتتمحور رسالتنا حول جعل تعليم العلوم والتكنولوجيا والهندسة والرياضيات تجربةً شيّقة ومتاحة للجميع، وذلك بدمج الفيزياء مع إرث مصر الحضاري العريق في قالب مغامرة درامية آسرة."
            />
          </p>
          <p>
            <T
              en="Participants form teams of up to three and work together to solve story-driven physics challenges, all integrated into an immersive Egyptian mythology narrative. As teams progress through four rounds of the League, they collect six ancient fragments: powerful artifacts said to hold the key to understanding the universe's fundamental forces."
              ar="يُكوّن المشاركون فرقاً من ثلاثة أعضاء أو أقل، ويتعاونون معاً لحل تحديات الفيزياء ذات الطابع القصصي المدمجة في سردية غامرة من الأساطير المصرية القديمة. وكلما تقدمت الفرق في الجولات الأربع للدوري، جمعوا ستة شظايا أثرية قديمة يُقال إنها تحمل مفتاح فهم القوى الأساسية للكون."
            />
          </p>
          <p>
            <T
              en="This competition is designed to challenge students across all levels in physics, while fostering teamwork, problem-solving, and cultural appreciation. International students from every country are warmly welcome. By blending education with an epic adventure, we aim to inspire the next generation of scientists, engineers, and thinkers."
              ar="صُمِّمت هذه المسابقة لتحدي الطلاب في جميع مستوياتهم في الفيزياء، مع تعزيز روح العمل الجماعي وتنمية مهارات حل المشكلات والتقدير الثقافي. نرحب بحرارة بالطلاب الدوليين من كل بلدان العالم. ومن خلال الجمع بين التعليم والمغامرة الملحمية، نسعى إلى إلهام الجيل القادم من العلماء والمهندسين والمفكرين."
            />
          </p>
        </div>
      </div>

      {/* ---------- Competition Format ---------- */}
      <div className="glass-card">
        <h2 className="card-title">
          <T en="Competition Format" ar="شكل المسابقة" />
        </h2>
        <div className="card-content">
          <p>
            <T
              en="The competition is structured across four exciting rounds, each advancing teams deeper into the Egyptian adventure:"
              ar="تتكون المسابقة من أربع جولات مثيرة، تأخذ الفرق في رحلة أعمق إلى المغامرة المصرية في كل مرحلة:"
            />
          </p>
          <ul>
            {[
              {
                en: <><strong>Round 1 – First Round (June 20):</strong> The opening qualification round. All registered teams compete in science challenges spanning all areas of physics to earn their place in the next stage.</>,
                ar: <><strong>الجولة الأولى (20 يونيو):</strong> جولة التصفية الافتتاحية المفتوحة لجميع الفرق المسجلة، تتنافس فيها الفرق في تحديات علمية تغطي جميع مجالات الفيزياء لضمان مكانها في المرحلة التالية.</>,
              },
              {
                en: <><strong>Round 2 – Second Round (June 22):</strong> The field narrows. Qualifying teams face more demanding physics challenges, testing deeper understanding and team coordination.</>,
                ar: <><strong>الجولة الثانية (22 يونيو):</strong> تضيق دائرة المتنافسين. تواجه الفرق المتأهلة تحديات فيزيائية أكثر تعمقاً وصعوبة، تختبر مستوى الفهم المفاهيمي والتنسيق بين أعضاء الفريق.</>,
              },
              {
                en: <><strong>Round 3 – Semi-Final (June 24):</strong> Only the strongest teams remain. High-intensity physics problems push participants to their full potential.</>,
                ar: <><strong>الجولة الثالثة: نصف النهائي (24 يونيو):</strong> لا تبقى إلا الفرق الأقوى. مسائل فيزيائية عالية الكثافة تدفع المشاركين إلى بلوغ أقصى طاقاتهم وإمكاناتهم.</>,
              },
              {
                en: <><strong>Round 4 – Final Round (June 27):</strong> The ultimate showdown. The top three finalist teams battle for glory and incredible prizes in the grand finale.</>,
                ar: <><strong>الجولة الرابعة: النهائي الكبير (27 يونيو):</strong> المواجهة الكبرى الحاسمة. تتنافس أفضل ثلاث فرق على اللقب والجوائز الاستثنائية في حفل الختام الكبير.</>,
              },
            ].map((item, i) => (
              <li key={i}>
                <T en={item.en} ar={item.ar} />
              </li>
            ))}
          </ul>
          <p>
            <T
              en="All rounds are held online, making the competition fully accessible to international students regardless of location."
              ar="تُعقد جميع الجولات عبر الإنترنت، مما يجعل المسابقة متاحة بالكامل للطلاب الدوليين بغض النظر عن موقعهم."
            />
          </p>
        </div>
      </div>

      {/* ---------- International Eligibility ---------- */}
      <div className="glass-card">
        <h2 className="card-title">
          <T en="International Eligibility" ar="الأهلية الدولية" />
        </h2>
        <div className="card-content">
          <p>
            <T
              en="Pharaohs' Fragments League is fully open to international students. We proudly welcome participants from every country across the globe."
              ar="دوري شظايا الفراعنة مفتوح بالكامل للطلاب الدوليين. نرحب بفخر بالمشاركين من كل دولة حول العالم."
            />
          </p>
          <p><strong><T en="Who can participate:" ar="من يمكنه المشاركة:" /></strong></p>
          <ul>
            {[
              { en: <><strong>Middle School Students:</strong> Grade 6 to Grade 9 (or equivalent)</>, ar: <><strong>طلاب المرحلة الإعدادية:</strong> الصف 6 إلى 9 (أو ما يعادله)</> },
              { en: <><strong>High School Students:</strong> Grade 10 to Grade 12 (or equivalent)</>, ar: <><strong>طلاب المرحلة الثانوية:</strong> الصف 10 إلى 12 (أو ما يعادله)</> },
              { en: <><strong>Bachelor's Students:</strong> Undergraduate university students in any field</>, ar: <><strong>طلاب البكالوريوس:</strong> طلاب الجامعة في أي مجال</> },
            ].map((item, i) => (
              <li key={i}><T en={item.en} ar={item.ar} /></li>
            ))}
          </ul>
          <p>
            <T
              en="All rounds are held entirely online — no travel required. Students from any country may register individually or as a team of up to three participants."
              ar="تُعقد جميع الجولات عبر الإنترنت بالكامل — لا يلزم السفر. يمكن للطلاب من أي دولة التسجيل بشكل فردي أو كفريق من ثلاثة مشاركين."
            />
          </p>
        </div>
      </div>

      {/* ---------- Organizers ---------- */}
      <div className="glass-card" id="organizers">
        <h2 className="card-title">
          <T en="Organizers" ar="المنظمون" />
        </h2>
        <div className="card-content">
          <p>
            <T
              en="Pharaohs' Fragments is brought to you by the IPhFL team, a group of dedicated physics enthusiasts committed to creating an exceptional educational experience."
              ar="شظايا الفراعنة تُقدَّم إليكم بواسطة فريق IPhFL، مجموعة من المتحمسين للفيزياء المُخلصين لإرساء تجربة تعليمية استثنائية تجمع بين العلم والتراث."
            />
          </p>
          <p>
            <T
              en="We are a group of passionate students from Egypt who share a love for science and our country's rich history, working under the supervision of Dr. Mohamed Ali. Our team came together with the vision of creating a unique educational experience that would inspire students worldwide to explore the wonders of physics."
              ar="نحن مجموعة من الطلاب المتحمسين في مصر، نعمل تحت إشراف الدكتور محمد علي، وتجمعنا شغف مشترك بالعلوم وحب عميق لتاريخ وطننا الغني. التقى فريقنا بدافع الرغبة في خلق تجربة تعليمية استثنائية تُلهم الطلاب في أرجاء العالم كافة لاستكشاف عجائب الفيزياء."
            />
          </p>
          <p>
            <T
              en="Our organizing committee includes students specializing in physics, computer science, and history, allowing us to create a truly interdisciplinary competition that bridges ancient wisdom with modern scientific knowledge."
              ar="تضم لجنتنا التنظيمية طلاباً متخصصين في الفيزياء وعلوم الحاسب والتاريخ، مما يُمكّننا من تصميم مسابقة متعددة التخصصات بامتياز، تجسر الهوة بين الحكمة القديمة والمعرفة العلمية الحديثة."
            />
          </p>
        </div>

        {/* Supervisor */}
        <MemberCard
          photo={SUPERVISOR.photo}
          alt={SUPERVISOR.alt}
          role={SUPERVISOR.role}
          name={SUPERVISOR.name}
          desc={SUPERVISOR.desc}
        />

        {/* Three organizing members */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginTop: '1rem',
          }}
        >
          {TEAM_MEMBERS.map((m, i) => (
            <MemberCard key={i} photo={m.photo} alt={m.name.en} role={m.role} name={m.name} desc={m.desc} />
          ))}
        </div>

        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '1rem', fontSize: '0.9rem' }}>
          <T
            en="The IPhFL Team — Organized by passionate students under expert supervision"
            ar="فريق IPhFL — منظم من قبل طلاب متحمسين تحت إشراف خبراء"
          />
        </p>
      </div>

      {/* ---------- Last Season ---------- */}
      <div className="glass-card" id="last-season">
        <h2 className="card-title">
          <T en="Last Season" ar="الموسم الماضي" /> — <T {...LAST_SEASON.label} />
        </h2>
        <div className="card-content">
          <p><T {...LAST_SEASON.summary} /></p>
        </div>

        {/* Headline numbers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '1rem',
            textAlign: 'center',
            margin: '1rem 0',
          }}
        >
          {LAST_SEASON.stats.map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{s.value}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}><T {...s.label} /></div>
            </div>
          ))}
        </div>

        {/* Best three teams */}
        <h3><T en="Top Three Teams" ar="أفضل ثلاث فرق" /></h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginTop: '0.5rem',
          }}
        >
          {LAST_SEASON.topThree.map((t, i) => (
            <div key={i} className="team-member-card">
              <div style={{ fontSize: '2.5rem' }} aria-hidden="true">{MEDALS[i]}</div>
              <div className="team-member-role">
                <T
                  en={['1st Place', '2nd Place', '3rd Place'][i]}
                  ar={['المركز الأول', 'المركز الثاني', 'المركز الثالث'][i]}
                />
              </div>
              <div className="team-member-name">{t.team}</div>
              <div className="team-member-desc">{t.country}</div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>{t.members.join(' • ')}</div>
              <div style={{ marginTop: '0.5rem', fontWeight: 600 }}>
                <T en="Score" ar="الدرجة" />: {t.score}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ---------- Contact ---------- */}
      <div className="glass-card">
        <h2 className="card-title">
          <T en="Contact Us" ar="اتصل بنا" />
        </h2>

        <div className="contact-info">
          <h3><T en="General Inquiries" ar="استفسارات عامة" /></h3>
          <p>
            Email:{' '}
            <a href="mailto:support@pharaohleague.org">support@pharaohleague.org</a>
          </p>
        </div>

        <ContactForm
          form={form}
          loading={loading}
          onChange={handleChange}
          onSubmit={handleSubmit}
        />
      </div>
    </>
  );
}

export function ContactForm({ form, loading, onChange, onSubmit }) {
  const { lang } = useLang();
  const p = (en, ar) => lang === 'ar' ? ar : en;

  return (
    <form onSubmit={onSubmit}>
      <div className="form-group">
        <label className="form-label">{p('Your Name', 'اسمك')}</label>
        <input
          className="form-input"
          type="text"
          name="name"
          value={form.name}
          onChange={onChange}
          placeholder={p('Full name', 'الاسم الكامل')}
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label">{p('Your Email', 'بريدك الإلكتروني')}</label>
        <input
          className="form-input"
          type="email"
          name="email"
          value={form.email}
          onChange={onChange}
          placeholder="you@example.com"
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label">{p('Subject', 'الموضوع')}</label>
        <input
          className="form-input"
          type="text"
          name="subject"
          value={form.subject}
          onChange={onChange}
          placeholder={p('What is this about?', 'موضوع رسالتك')}
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label">{p('Message', 'الرسالة')}</label>
        <textarea
          className="form-textarea"
          name="message"
          value={form.message}
          onChange={onChange}
          rows={5}
          placeholder={p('Your message here...', 'اكتب رسالتك هنا...')}
          required
        />
      </div>
      <button className="submit-btn" type="submit" disabled={loading}>
        {loading ? p('Sending…', 'جاري الإرسال…') : p('Send Message', 'إرسال الرسالة')}
      </button>
    </form>
  );
}