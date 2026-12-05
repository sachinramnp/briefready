/** Hand-written word lists. Each entry is [display name, regular expression source]. */
export const DELIVERABLES: [string, string][] = [
  ['E-commerce website', 'e-?commerce (?:web ?site|site|store)|online (?:store|shop)'],
  ['Landing page', 'landing page'],
  ['Portfolio website', 'portfolio (?:web ?site|site)'],
  ['Portal', '(?:client |customer |student )?portal'],
  ['Web app', 'web ?app(?:lication)?'],
  ['Mobile app', '(?:mobile|android|ios|iphone) app(?:lication)?'],
  ['Website', 'web ?site|webpage|site'],
  ['App', 'app(?:lication)?'],
  ['Dashboard', 'dashboard'],
  ['Logo', '(?:new )?logo(?: design)?'],
  ['Poster', 'poster'],
  ['Brochure', 'brochure'],
  ['Flyer', 'flyer'],
];

export const FEATURES: [string, string][] = [
  ['Online ordering', 'online order(?:s|ing)?|order(?:ing)? (?:food|online)'],
  ['File upload', 'file uploads?|upload(?:ing)? (?:files?|documents?)'],
  ['Downloads', 'download(?:ing)? (?:invoices?|files?|reports?|receipts?)'],
  ['Contact form', 'contact form|enquiry form|inquiry form'],
  ['User login', 'log ?in|sign ?in|sign ?up|user accounts?|registration'],
  ['Online payments', 'online payments?|payment gateway|payments?|pay(?:ing)? online|upi|razorpay|stripe|paypal'],
  ['Shopping cart', 'shopping cart|cart|checkout'],
  ['Search', 'search(?: bar| option| function)?'],
  ['Online booking', '(?:online )?(?:booking|appointment|reservation)s?(?: system| form)?'],
  ['Photo gallery', '(?:photo |image )?gallery'],
  ['Blog', 'blog'],
  ['Admin panel', 'admin (?:panel|dashboard|area|login)'],
  ['Newsletter signup', 'newsletter'],
  ['Live chat', 'live chat|chat ?bot'],
  ['Map', '(?:google )?maps?'],
  ['Testimonials', 'testimonials?|reviews section'],
  ['WhatsApp link', 'whatsapp(?: button| chat| link)?'],
  ['Social media links', 'social media(?: links| icons)?'],
  ['Multiple languages', 'multi-?lingual|multiple languages'],
  ['Mobile-friendly layout', 'mobile[- ]friendly|responsive|works? (?:well )?on (?:mobiles?|phones?)'],
  ['Search engine optimisation', 'seo'],
  ['Product catalogue', 'product (?:catalog(?:ue)?|list(?:ing)?s?)'],
];

export const VAGUE: [string, string][] = [
  ['modern', 'modern'], ['simple', 'simple'], ['clean', 'clean'], ['professional', 'professional(?:-looking)?'],
  ['nice', 'nice(?:-looking)?'], ['good', 'good(?:-looking)?'], ['attractive', 'attractive'], ['beautiful', 'beautiful'],
  ['stylish', 'stylish|sleek|fancy|cool'], ['premium', 'premium'], ['minimal', 'minimal(?:ist(?:ic)?)?'],
  ['basic', 'basic'], ['user-friendly', 'user[- ]friendly|easy to use|intuitive'], ['fast', 'fast'],
  ['cheap', 'cheap|affordable|low[- ]cost|reasonable'], ['quickly', 'quick(?:ly)?'],
  ['ASAP', 'asap|as soon as possible'], ['soon', 'soon'], ['urgent', 'urgent(?:ly)?'],
  ['some', 'some|a few|few|several|a couple of'], ['etc.', 'etc\\.?|and so on|and more'],
  ['something like', 'something like|similar to|kind of like'],
];

export const TECHNOLOGY = 'wordpress|shopify|wix|webflow|squarespace|react|next\\.?js|flutter|django|laravel|php';
