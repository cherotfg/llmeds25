// Sample data for standalone/preview mode.
// In production, data comes dynamically from bridge.toolResult.
const SAMPLE_DATA = [
  {
    name: 'Obstetrics & Gynaecology',
    description: 'Comprehensive care of the female reproductive system across all life stages, from antenatal and delivery care to management of menstrual disorders, fibroids, endometriosis and menopause.',
    category: "Women's Services",
    image_url: 'https://www.kkh.com.sg/adobe/dynamicmedia/deliver/dm-p-oid--JqCZpr4gmYKfeMnlqRVD8oOf_e248huXQTjXYCcI8k1uSp-cJhQpzmoCZcP8BsW3koppbJXk5tMVBnByC2Fqk0ac3yBuu61hzuoDJezaFc0OzrSjNuilO1-vIf6pzIUX/kkh.jpg',
  },
  {
    name: 'KK Breast Centre',
    description: 'A one-stop multidisciplinary centre for breast health offering digital mammography, ultrasound, MRI, image-guided biopsy, oncologic and reconstructive breast surgery, and emotional support.',
    image_url: 'https://www.kkh.com.sg/content/dam/singhealth-web/kkh/breast-centre.png',
    category: "Women's Services",
  },
  {
    name: 'Allergy Service',
    description: 'Comprehensive paediatric allergy service managing food allergy, eczema, asthma, allergic rhinitis and anaphylaxis, recognised as a WHO Centre of Excellence.',
    image_url: 'https://www.kkh.com.sg/content/dam/singhealth-web/kkh/allergy.png',
    category: "Children's Services",
  },
];

// Brand palette from BuildWidgetRequest — used to derive the header background.
const PALETTE = [];
function getThemedCardBg(palette) {
  if (!palette || !palette[0]) return null;
  let hex = palette[0].replace('#', '');
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  if (hex.length !== 6) return null;
  let [r, g, b] = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  const lum = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  const relLum = (r, g, b) => 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
  if (relLum(r, g, b) <= 0.12) return { bg: `#${hex}`, fg: '#ffffff' };
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (relLum(Math.round(r * m), Math.round(g * m), Math.round(b * m)) > 0.12) hi = m; else lo = m; }
  const dr = Math.round(r * lo), dg = Math.round(g * lo), db = Math.round(b * lo);
  return { bg: `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`, fg: '#ffffff' };
}
const theme = getThemedCardBg(PALETTE);

const CARD_COLORS = ['#378ef0', '#9256d9', '#0fb5ae', '#e68619', '#d83790', '#2dca72', '#4046ca', '#72b340'];

const FIELDS = [
  { name: 'patient_name', label: 'Full name of the patient.', type: 'text', required: true },
  { name: 'contact_number', label: 'Phone number to reach the patient.', type: 'tel', required: true },
  { name: 'email', label: 'Email address for appointment correspondence.', type: 'email', required: false },
  { name: 'specialty', label: 'The clinical specialty or service the appointment is for.', type: 'select', required: true },
  { name: 'preferred_date', label: 'Preferred appointment date.', type: 'date', required: false },
];

function labelFor(field) {
  return field.name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function decorate(block, bridge) {
  // Specialty dropdown is always populated from the static service list.
  const items = SAMPLE_DATA;
  let confirmation = null;

  if (bridge) {
    bridge.applyHostStyles();
    const isPreview = bridge.hostContext?.preview === true;
    if (!isPreview) {
      const _result = await bridge.toolResult;
      const structuredContent = _result?.structuredContent || _result;
      // Action tool — production result is a confirmation object (confirmation_id, status, message).
      if (structuredContent && (structuredContent.confirmation_id || structuredContent.status || structuredContent.message)) {
        confirmation = {
          confirmation_id: structuredContent.confirmation_id,
          status: structuredContent.status,
          message: structuredContent.message,
        };
      }
    }
  }

  block.textContent = '';
  renderForm(block, items, bridge, confirmation);

  if (bridge) {
    bridge.reportSize(block.offsetWidth, block.offsetHeight);
    let resizeTimer;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => bridge.reportSize(block.offsetWidth, block.offsetHeight), 150);
    });
    ro.observe(block);
  }
}

function renderConfirmation(block, confirmation) {
  const card = document.createElement('div');
  card.className = 'ra-card ra-card--confirmed';

  const header = document.createElement('div');
  header.className = 'ra-header';
  header.style.background = theme?.bg ?? '#1a1a1a';
  header.style.color = theme?.fg ?? '#fff';

  const title = document.createElement('h3');
  title.className = 'ra-title';
  title.textContent = 'Appointment Request Received';
  header.appendChild(title);

  if (confirmation.confirmation_id) {
    const ref = document.createElement('p');
    ref.className = 'ra-desc';
    ref.textContent = `Reference: ${confirmation.confirmation_id}`;
    header.appendChild(ref);
  }
  card.appendChild(header);

  const body = document.createElement('div');
  body.className = 'ra-confirm-body';

  if (confirmation.status) {
    const status = document.createElement('span');
    status.className = 'ra-status';
    status.textContent = confirmation.status;
    body.appendChild(status);
  }

  const msg = document.createElement('p');
  msg.className = 'ra-confirm-msg';
  msg.textContent = confirmation.message || 'Your appointment request has been received. Our team will be in touch shortly.';
  body.appendChild(msg);

  card.appendChild(body);
  block.appendChild(card);
}

function renderForm(block, items, bridge, confirmation) {
  if (confirmation) {
    renderConfirmation(block, confirmation);
    return;
  }

  const card = document.createElement('div');
  card.className = 'ra-card';

  // Hero image
  const hero = document.createElement('div');
  hero.className = 'ra-hero';
  const heroItem = items[0] || {};
  const fallbackColor = CARD_COLORS[0];
  if (heroItem.image_url) {
    const img = document.createElement('img');
    img.src = heroItem.image_url;
    img.alt = heroItem.name || 'Clinic';
    img.className = 'ra-hero-img';
    img.onerror = () => {
      const d = document.createElement('div');
      d.className = 'ra-hero-fallback';
      d.style.backgroundColor = fallbackColor;
      if (img.parentNode) img.parentNode.replaceChild(d, img);
    };
    hero.appendChild(img);
  } else {
    const d = document.createElement('div');
    d.className = 'ra-hero-fallback';
    d.style.backgroundColor = fallbackColor;
    hero.appendChild(d);
  }
  card.appendChild(hero);

  // Header (title + description) on themed background
  const header = document.createElement('div');
  header.className = 'ra-header';
  header.style.background = theme?.bg ?? '#1a1a1a';
  header.style.color = theme?.fg ?? '#fff';

  const title = document.createElement('h3');
  title.className = 'ra-title';
  title.textContent = 'Request an Appointment';
  header.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'ra-desc';
  desc.textContent = 'Book a clinic appointment at KKH. Fill in your details and preferred specialty below.';
  header.appendChild(desc);
  card.appendChild(header);

  // Form
  const form = document.createElement('form');
  form.className = 'ra-form';
  form.addEventListener('submit', (e) => e.preventDefault());

  FIELDS.forEach((field) => {
    const wrap = document.createElement('div');
    wrap.className = 'ra-field';

    const label = document.createElement('label');
    label.className = 'ra-label';
    label.setAttribute('for', `ra-${field.name}`);
    label.textContent = labelFor(field) + (field.required ? ' *' : '');
    wrap.appendChild(label);

    let input;
    if (field.type === 'select') {
      input = document.createElement('select');
      input.className = 'ra-input';
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = 'Select a specialty…';
      ph.disabled = true;
      ph.selected = true;
      input.appendChild(ph);
      items.forEach((it) => {
        if (!it || !it.name) return;
        const opt = document.createElement('option');
        opt.value = it.name;
        opt.textContent = it.name;
        input.appendChild(opt);
      });
    } else {
      input = document.createElement('input');
      input.className = 'ra-input';
      input.type = field.type;
      input.placeholder = field.label;
    }
    input.id = `ra-${field.name}`;
    input.name = field.name;
    if (field.required) input.required = true;
    wrap.appendChild(input);
    form.appendChild(wrap);
  });

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'ra-submit';
  submit.textContent = 'Request Appointment';
  submit.addEventListener('click', (e) => {
    e.preventDefault();
    const name = form.querySelector('#ra-patient_name')?.value?.trim();
    const contact = form.querySelector('#ra-contact_number')?.value?.trim();
    const specialty = form.querySelector('#ra-specialty')?.value?.trim();
    const date = form.querySelector('#ra-preferred_date')?.value?.trim();
    if (!name || !contact || !specialty) {
      form.querySelectorAll('.ra-input[required]').forEach((el) => {
        if (!el.value?.trim()) el.classList.add('ra-invalid');
        else el.classList.remove('ra-invalid');
      });
      return;
    }
    if (bridge) {
      let msg = `I'd like to request an appointment at KKH for ${specialty}. Patient name: ${name}, contact number: ${contact}`;
      if (date) msg += `, preferred date: ${date}`;
      msg += '.';
      bridge.sendMessage(msg);
    }
  });
  form.appendChild(submit);

  card.appendChild(form);
  block.appendChild(card);
}
