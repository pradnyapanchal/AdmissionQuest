const fs = require('fs');
const path = require('path');

const htmlPath = 'C:/Users/Pradnya/.gemini/antigravity/brain/45c52be7-cf72-408b-b11d-8e437fe3ae7e/.user_uploaded/media_1795673150720_c5a73d95.html';
const rawHtml = fs.readFileSync(htmlPath, 'utf8');

// 1. Extract CSS
const styleMatch = rawHtml.match(/<style>([\s\S]*?)<\/style>/i);
const homepageCss = styleMatch ? styleMatch[1] : '';

// 2. Extract Body HTML (without script tags)
const bodyStart = rawHtml.indexOf('<body');
const bodyOpenTagEnd = rawHtml.indexOf('>', bodyStart) + 1;
const bodyEnd = rawHtml.lastIndexOf('</body>');
const fullBody = rawHtml.slice(bodyOpenTagEnd, bodyEnd);

// Separate scripts and pure markup
const scriptRegex = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
let pureBodyHtml = fullBody.replace(scriptRegex, '').trim();

// 3. Extract all scripts
const scripts = [];
let match;
while ((match = scriptRegex.exec(fullBody)) !== null) {
  const scriptContent = match[0].replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '').trim();
  if (scriptContent) {
    scripts.push(scriptContent);
  }
}

// Write homepage-html.json
fs.writeFileSync(
  path.join(__dirname, '../src/data/homepage-html.json'),
  JSON.stringify({ html: pureBodyHtml }),
  'utf8'
);
console.log('Wrote pure body HTML to homepage-html.json. Length:', pureBodyHtml.length);

// Build public/admissionquest-homepage.js
const combinedScript = `
/**
 * AdmissionQuest v49 Interactive Engine
 * Runs Three.js canvas, 2D India map canvas, navigation, calculators, FAQs, accordions, and redirect bindings.
 */
window.initAdmissionQuest = function() {
  if (window._aq_v49_initialized) return;
  window._aq_v49_initialized = true;

  try {
    ${scripts.join('\n\n/* ---- Script Segment ---- */\n')}
  } catch (err) {
    console.error("AdmissionQuest Homepage Engine error:", err);
  }

  // Bind Search and Navigation Redirects to Listing Pages
  try {
    const sbBtn = document.querySelector('.sb .btn');
    if (sbBtn) {
      sbBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const catSelect = document.getElementById('scat');
        const stateSelect = document.getElementById('sst');
        const citySelect = document.getElementById('sct');

        let cat = catSelect ? catSelect.value : 'eng';
        let route = '/engineering-colleges';
        if (cat === 'board' || cat === 'boarding') route = '/boarding-schools';
        else if (cat === 'mgmt' || cat === 'management') route = '/management-colleges';

        const params = new URLSearchParams();
        if (stateSelect && stateSelect.value) params.append('state', stateSelect.value);
        if (citySelect && citySelect.value) params.append('city', citySelect.value);

        const target = route + (params.toString() ? '?' + params.toString() : '');
        window.location.href = target;
      });
    }

    // Popular chips binding
    document.querySelectorAll('.pop a').forEach(function(a) {
      a.addEventListener('click', function(e) {
        e.preventDefault();
        const text = (a.textContent || '').trim();
        if (text === 'Dehradun') window.location.href = '/boarding-schools?city=Dehradun';
        else if (text === 'Bengaluru') window.location.href = '/engineering-colleges?city=Bengaluru';
        else if (text === 'Pune') window.location.href = '/engineering-colleges?city=Pune';
        else if (text === 'MBA') window.location.href = '/management-colleges?programme=MBA';
        else if (text === 'B.Tech') window.location.href = '/engineering-colleges?level=undergraduate';
        else window.location.href = '/engineering-colleges?search=' + encodeURIComponent(text);
      });
    });

    // Path Panel Browse Buttons
    document.querySelectorAll('.pn a.btn').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        const href = btn.getAttribute('href') || '';
        if (href.includes('board') || href.includes('boarding')) {
          e.preventDefault();
          window.location.href = '/boarding-schools';
        } else if (href.includes('mgmt') || href.includes('management')) {
          e.preventDefault();
          window.location.href = '/management-colleges';
        } else if (href.includes('eng') || href.includes('engineering')) {
          e.preventDefault();
          window.location.href = '/engineering-colleges';
        }
      });
    });

    // Nav bar links
    document.querySelectorAll('#nv .nl a').forEach(function(a) {
      const href = a.getAttribute('href') || '';
      if (href.startsWith('#boarding-schools') || href.startsWith('listing')) {
        a.addEventListener('click', function(e) {
          e.preventDefault();
          window.location.href = '/boarding-schools';
        });
      }
    });

  } catch(e) {
    console.error("Binding error:", e);
  }
};

// Auto-run if DOM ready
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  setTimeout(window.initAdmissionQuest, 50);
} else {
  document.addEventListener('DOMContentLoaded', window.initAdmissionQuest);
}
`;

fs.writeFileSync(
  path.join(__dirname, '../public/admissionquest-homepage.js'),
  combinedScript,
  'utf8'
);
console.log('Wrote public/admissionquest-homepage.js. Scripts count:', scripts.length);

// Extract listing styles
const listingHtmlPath = 'C:/Users/Pradnya/.gemini/antigravity/brain/45c52be7-cf72-408b-b11d-8e437fe3ae7e/.user_uploaded/media_1795673150720_8c321d91.html';
const listingHtml = fs.readFileSync(listingHtmlPath, 'utf8');
const listingStyleMatch = listingHtml.match(/<style>([\s\S]*?)<\/style>/i);
const listingCss = listingStyleMatch ? listingStyleMatch[1] : '';

// Merge both into admissionquest.css
const mergedCss = `/* =========================================================================
   ADMISSIONQUEST V49 HOMEPAGE STYLES (EXACT DARK NAVY 3D DESIGN)
   ========================================================================= */
${homepageCss}

/* =========================================================================
   ADMISSIONQUEST LISTINGS & PROFILE STYLES (TICKET DESIGN, FILTERS, TABS)
   ========================================================================= */
${listingCss}
`;

fs.writeFileSync(
  path.join(__dirname, '../src/app/admissionquest.css'),
  mergedCss,
  'utf8'
);
console.log('Successfully wrote unified src/app/admissionquest.css! Total bytes:', mergedCss.length);
