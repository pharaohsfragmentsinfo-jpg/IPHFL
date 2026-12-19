import { useLang } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { lang } = useLang();
  return (
    <footer className="footer">
      <p>
        {lang === 'ar'
          ? 'شظايا الفراعنة © 2027 | دوري علوم دولي'
          : "Pharaohs' Fragments © 2027 | An International Science League"}
      </p>
    </footer>
  );
}
