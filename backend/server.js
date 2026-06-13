const express = require('express');
const multer = require('multer');
const cors = require('cors');
const Groq = require('groq-sdk');
require('dotenv').config();

const app = express();

// Set to 4MB to match Groq's maximum allowed size for base64 image requests
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 } 
});

app.use(cors());
app.use(express.json({ limit: '4mb' }));

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.get('/', (req, res) => {
  res.send('✅ Prescription Analyzer running with GROQ!');
});

app.post('/analyze', upload.single('prescription'), async (req, res) => {
  try {
    console.log('📩 Received prescription...');

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('🤖 Calling Groq Llama Vision...');

    const imageBase64 = req.file.buffer.toString('base64');
    const dataUrl = `data:${req.file.mimetype};base64,${imageBase64}`;

    const prompt = `Analyze this medical prescription. Return ONLY:

**Disease/Condition:** (simple words)

**Tablets Prescribed:**
| Tablet Name | Dosage | When to Take |
|-------------|--------|--------------|

Keep it short and clear for a common person.`;

    const completion = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } }
          ]
        }
      ],
      temperature: 0.5,
      max_tokens: 1024,
    });

    const responseText = completion.choices[0].message.content;
    console.log('✅ Analysis complete!');

    res.json({ success: true, result: responseText });
  } catch (error) {
    console.error('❌ Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`✅ Using GROQ (meta-llama/llama-4-scout-17b-16e-instruct)`);
});