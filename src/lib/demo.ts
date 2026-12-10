import { tri, type Guide, type Field } from "./model";
const no = tri("", "", "");
const rows = [
  [
    tri("Full name", "සම්පූර්ණ නම", "முழுப் பெயர்"),
    tri(
      "What is your full name?",
      "ඔබේ සම්පූර්ණ නම කුමක්ද?",
      "உங்கள் முழுப் பெயர் என்ன?",
    ),
    tri(
      "Use the spelling on your identity document.",
      "හැඳුනුම්පතේ ඇති ආකාරයට ලියන්න.",
      "அடையாள ஆவணத்தில் உள்ளபடி எழுதவும்.",
    ),
    "fullName",
    "text",
  ],
  [
    tri("Date of birth", "උපන් දිනය", "பிறந்த தேதி"),
    tri("When were you born?", "ඔබේ උපන් දිනය කුමක්ද?", "உங்கள் பிறந்த தேதி என்ன?"),
    no,
    "birthDate",
    "date",
  ],
  [
    tri("Occupation", "රැකියාව", "தொழில்"),
    tri("What is your occupation?", "ඔබේ රැකියාව කුමක්ද?", "உங்கள் தொழில் என்ன?"),
    tri(
      "This practice form says to write ‘None’ if you have no occupation.",
      "මෙම පුහුණු පෝරමයට අනුව රැකියාවක් නැත්නම් ‘None’ ලියන්න.",
      "இந்தப் பயிற்சிப் படிவத்தில் தொழில் இல்லையெனில் ‘None’ என எழுதவும்.",
    ),
    "other",
    "text",
  ],
] as const;
const fields: Field[] = rows.map(([label, question, hint, identity, kind]) => ({
  label,
  question,
  hint,
  identity,
  kind,
  page: 1,
  original: label.en,
  required: true,
  pdfName: "",
  options: [],
}));
export const demo: Guide = {
  title: tri(
    "Community registration · practice form",
    "ප්‍රජා ලියාපදිංචිය · පුහුණු පෝරමය",
    "சமூகப் பதிவு · பயிற்சிப் படிவம்",
  ),
  summary: tri(
    "A fictional form for trying guided answers, private autofill and PDF export.",
    "මඟපෙන්වන ප්‍රශ්න, ස්වයං පිරවීම හා PDF බාගැනීම සඳහා පුහුණු පෝරමයකි.",
    "வழிகாட்டல், தானியங்கு நிரப்பல் மற்றும் PDF பதிவிறக்கத்திற்கான பயிற்சிப் படிவம்.",
  ),
  fields,
  readable: true,
  attachments: [
    {
      text: tri(
        "For this practice form, prepare a copy of an identity document.",
        "මෙම පුහුණු පෝරමයට හැඳුනුම්පතේ පිටපතක් සූදානම් කරන්න.",
        "இந்தப் பயிற்சிப் படிவத்திற்கு அடையாள ஆவண நகலைத் தயாரிக்கவும்.",
      ),
      page: 1,
    },
  ],
  steps: [
    {
      text: tri(
        "Download and review the practice answers. This sample has no receiving office.",
        "පිළිතුරු බාගෙන පරීක්ෂා කරන්න. මෙය භාරගන්නා කාර්යාලයක් නැත.",
        "விடைகளைப் பதிவிறக்கிச் சரிபார்க்கவும். இதற்குச் சமர்ப்பிக்கும் அலுவலகம் இல்லை.",
      ),
      page: 1,
    },
  ],
  uncertainties: [],
};
