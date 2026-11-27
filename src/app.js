require('dotenv').config();

const express = require('express');
const classifyRoutes = require('./routes/classify.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json());
app.use('/api', classifyRoutes);
app.use(errorHandler);

module.exports = app;

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
