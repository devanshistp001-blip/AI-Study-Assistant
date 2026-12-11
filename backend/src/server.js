import 'dotenv/config';
import app from './app.js';
import connectDB from './config/database.js';

const port = process.env.PORT || 5000;

await connectDB();

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on port ${port}`);
});
