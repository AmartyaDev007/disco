import express from 'express';

const PORT = 3000;

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
  });
});

app.listen(PORT, () => {
  console.log(`success: server running on PORT: ${PORT}`);
});
