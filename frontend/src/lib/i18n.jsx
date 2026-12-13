import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

// Interface text in English and Hindi. Content from the admin panel stays as entered.
const dict = {
  en: {
    'nav.home': 'Home',
    'nav.about': 'About us',
    'nav.departments': 'Departments',
    'nav.doctors': 'Doctors',
    'nav.treatments': 'Treatments',
    'nav.equipment': 'Equipment',
    'nav.medicines': 'Medicines',
    'nav.contact': 'Contact',
    'nav.more': 'More',
    'nav.gallery': 'Gallery',
    'nav.blog': 'Health blog',
    'nav.faq': 'FAQ',
    'nav.insurance': 'Insurance & TPA',
    'nav.feedback': 'Patient feedback',
    'nav.appointment': 'Book appointment',
    'cta.book': 'Book appointment',
    'cta.call': 'Call now',
    'cta.directions': 'Get directions',
    'cta.whatsapp': 'WhatsApp',
    'cta.emergency': 'Emergency',
    'cta.bookShort': 'Book',
    'cta.callShort': 'Call',
    'nav.menu': 'Menu',
    'nav.search': 'Search',
    'bar.emergency': 'Emergency 24×7',
    'bar.ambulance': 'Ambulance',
    'opd.title': 'Today in OPD',
    'opd.in': 'In OPD now',
    'opd.later': 'Later today',
    'opd.done': 'Finished',
    'opd.leave': 'On leave',
    'opd.none': 'No regular OPD today. Emergency and pharmacy are open 24×7.',
    'opd.timetable': 'Weekly OPD timetable',
    'search.placeholder': 'Search a doctor, department or treatment',
    'search.empty': 'Nothing found. Try another word, or call us and we will guide you.',
    'home.departments': 'Departments and services',
    'home.doctors': 'Meet our doctors',
    'home.why': 'Why families choose Navyug',
    'home.stories': 'What our patients say',
    'home.partners': 'Is my insurance accepted here?',
    'home.blog': 'Health tips and news',
    'home.visit': 'Visit us',
    'stats.beds': 'Beds',
    'stats.doctors': 'Doctors',
    'stats.departments': 'Departments',
    'stats.patients': 'Patients treated',
    'stats.years': 'Years of service',
    'doctor.profile': 'View profile',
    'doctor.years': 'yrs experience',
    'doctor.speaks': 'Speaks',
    'footer.quick': 'Quick links',
    'footer.opd': 'OPD timings',
    'footer.contact': 'Contact',
    'footer.follow': 'Follow us',
    'common.viewAll': 'View all',
    'common.readMore': 'Read more',
    'common.loading': 'Loading…',
  },
  hi: {
    'nav.home': 'होम',
    'nav.about': 'हमारे बारे में',
    'nav.departments': 'विभाग',
    'nav.doctors': 'डॉक्टर',
    'nav.treatments': 'इलाज',
    'nav.equipment': 'उपकरण',
    'nav.medicines': 'दवाइयाँ',
    'nav.contact': 'संपर्क',
    'nav.more': 'और',
    'nav.gallery': 'गैलरी',
    'nav.blog': 'स्वास्थ्य ब्लॉग',
    'nav.faq': 'सामान्य सवाल',
    'nav.insurance': 'बीमा और टीपीए',
    'nav.feedback': 'मरीज़ों की राय',
    'nav.appointment': 'अपॉइंटमेंट बुक करें',
    'cta.book': 'अपॉइंटमेंट बुक करें',
    'cta.call': 'अभी कॉल करें',
    'cta.directions': 'रास्ता देखें',
    'cta.whatsapp': 'व्हाट्सऐप',
    'cta.emergency': 'इमरजेंसी',
    'cta.bookShort': 'बुक करें',
    'cta.callShort': 'कॉल',
    'nav.menu': 'मेन्यू',
    'nav.search': 'खोजें',
    'bar.emergency': 'इमरजेंसी 24×7',
    'bar.ambulance': 'एम्बुलेंस',
    'opd.title': 'आज की ओपीडी',
    'opd.in': 'अभी ओपीडी में',
    'opd.later': 'आज बाद में',
    'opd.done': 'समय समाप्त',
    'opd.leave': 'छुट्टी पर',
    'opd.none': 'आज नियमित ओपीडी नहीं है। इमरजेंसी और फ़ार्मेसी 24×7 खुली हैं।',
    'opd.timetable': 'साप्ताहिक ओपीडी समय-सारणी',
    'search.placeholder': 'डॉक्टर, विभाग या इलाज खोजें',
    'search.empty': 'कुछ नहीं मिला। दूसरा शब्द आज़माएँ या हमें कॉल करें।',
    'home.departments': 'विभाग और सेवाएँ',
    'home.doctors': 'हमारे डॉक्टर',
    'home.why': 'परिवार नवयुग को क्यों चुनते हैं',
    'home.stories': 'मरीज़ों की बातें',
    'home.partners': 'क्या मेरा बीमा यहाँ मान्य है?',
    'home.blog': 'स्वास्थ्य सुझाव और समाचार',
    'home.visit': 'हम तक पहुँचें',
    'stats.beds': 'बेड',
    'stats.doctors': 'डॉक्टर',
    'stats.departments': 'विभाग',
    'stats.patients': 'मरीज़ों का इलाज',
    'stats.years': 'वर्षों की सेवा',
    'doctor.profile': 'प्रोफ़ाइल देखें',
    'doctor.years': 'वर्ष अनुभव',
    'doctor.speaks': 'भाषाएँ',
    'footer.quick': 'उपयोगी लिंक',
    'footer.opd': 'ओपीडी समय',
    'footer.contact': 'संपर्क',
    'footer.follow': 'हमें फ़ॉलो करें',
    'common.viewAll': 'सभी देखें',
    'common.readMore': 'और पढ़ें',
    'common.loading': 'लोड हो रहा है…',
  },
};

const LangContext = createContext({ lang: 'en', setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
  // The server always renders English (that is what Google indexes). A visitor's saved choice is
  // applied right after the page hydrates, so the first browser render matches the server HTML.
  const [lang, setLang] = useState('en');
  const restored = useRef(false);
  useEffect(() => {
    if (!restored.current) {
      restored.current = true;
      const saved = localStorage.getItem('navyug_lang');
      if (saved && saved !== lang && dict[saved]) {
        setLang(saved);
        return;
      }
    }
    localStorage.setItem('navyug_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t: (k) => dict[lang]?.[k] ?? dict.en[k] ?? k }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);
