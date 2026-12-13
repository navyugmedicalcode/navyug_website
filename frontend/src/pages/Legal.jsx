import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import { useSite, fullAddress } from '../lib/site.jsx';

// Placeholder legal text — have it reviewed by the hospital's legal advisor before going live.
function content(name, c) {
  return {
    privacy: {
      title: 'Privacy policy',
      intro: `How ${name} collects, uses and protects your personal information.`,
      sections: [
        ['Information we collect', 'When you book an appointment or send an enquiry, we collect the details you enter — such as your name, mobile number, email, age, gender and the reason for your visit. We also collect basic, anonymous usage data (pages visited, device type) to improve the website.'],
        ['How we use it', 'We use your information only to respond to your request: to confirm and manage appointments, reply to enquiries, and send service messages you asked for. We do not sell or rent your personal information.'],
        ['Medical information', 'Do not share detailed medical records through website forms. Clinical information is collected and stored separately at the hospital under applicable medical confidentiality rules.'],
        ['Sharing', 'Your details are visible only to authorised hospital staff. We may share information with service providers who host our website and send emails on our behalf, under confidentiality obligations, or when required by law.'],
        ['Storage and security', 'Data is stored on secure cloud servers with encrypted connections (HTTPS), password-protected access and role-based permissions. We keep data only as long as needed for the purpose it was collected or as required by law.'],
        ['Your choices', `You can ask us to correct or delete the personal information you submitted through this website by writing to ${c.email || 'our email address'}.`],
        ['Cookies', 'The site stores your language preference in your browser. If analytics is enabled, it may use cookies to count visits. You can clear cookies from your browser settings at any time.'],
        ['Contact', `${name}, ${fullAddress(c)}. Email: ${c.email || '—'}. Phone: ${c.phone || '—'}.`],
      ],
    },
    terms: {
      title: 'Terms and conditions',
      intro: `The terms that apply when you use the ${name} website.`,
      sections: [
        ['Use of the website', 'This website provides information about the hospital, its doctors and services, and lets you request appointments and send enquiries. By using it you agree to these terms.'],
        ['Appointment requests', 'An online booking is a request. It is confirmed only when our staff contact you. Doctor timings may change due to emergencies or leave; we will try to inform you in advance.'],
        ['Not for emergencies', `Do not use website forms in a medical emergency. Call our emergency number ${c.emergency || ''} or visit the emergency department immediately.`],
        ['Accuracy of information', 'We work to keep information accurate, but services, timings, prices and availability may change without notice. Medicine availability shown online is indicative.'],
        ['Intellectual property', `Text, images, logos and design on this website belong to ${name} or are used with permission, and may not be copied without written consent.`],
        ['Links to other sites', 'Links to third-party websites (maps, social media, insurers) are provided for convenience. We are not responsible for their content or privacy practices.'],
        ['Governing law', 'These terms are governed by the laws of India. Disputes are subject to the jurisdiction of the courts where the hospital is located.'],
      ],
    },
    disclaimer: {
      title: 'Disclaimer',
      intro: 'Please read this before relying on information on this website.',
      sections: [
        ['General information only', 'Content on this website, including treatment descriptions and health articles, is for general awareness. It is not medical advice and is not a substitute for consultation with a qualified doctor.'],
        ['No doctor–patient relationship', 'Reading this website or submitting a form does not create a doctor–patient relationship. Diagnosis and treatment decisions are made only after an in-person examination.'],
        ['Results vary', 'Outcomes and recovery times mentioned are typical and vary from person to person. Testimonials reflect individual experiences.'],
        ['Emergencies', 'In an emergency, call the hospital emergency number or 108 immediately.'],
      ],
    },
  };
}

export default function Legal({ page }) {
  const { settings } = useSite();
  const p = content(settings.hospitalName, settings.contact)[page];
  return (
    <>
      <Seo title={p.title} description={p.intro} more={`Read the ${p.title.toLowerCase()} of ${settings.hospitalName}, Malviya Road, Basti, Uttar Pradesh.`} />
      <PageHero title={p.title} intro={p.intro} />
      <section className="section !pt-12">
        <div className="container-x max-w-3xl">
          <p className="mb-10 text-sm text-muted">Last updated: {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
          {p.sections.map(([h, text]) => (
            <div key={h} className="mb-8">
              <h2 className="text-2xl">{h}</h2>
              <p className="mt-3 text-[1.05rem] leading-relaxed text-ink/85">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
