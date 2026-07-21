import { SafetyDocument } from '../models/index.js';

class RAGService {
  constructor(aiService) {
    this.aiService = aiService;
  }

  async indexDocument(file, content, userId) {
    const chunks = this.chunkText(content, 500);
    const document = await SafetyDocument.create({
      title: file.originalname || file.title || 'Untitled',
      filename: file.originalname || file.filename || 'unknown',
      type: file.docType || 'other',
      content,
      chunks: chunks.map((text, index) => ({ text, index, embedding: [] })),
      uploadedBy: userId,
      tags: file.tags || [],
      fileSize: file.size || 0,
      mimeType: file.mimetype || 'text/plain',
    });
    return document;
  }

  chunkText(text, chunkSize = 500) {
    const words = text.split(/\s+/);
    const chunks = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(words.slice(i, i + chunkSize).join(' '));
    }
    return chunks;
  }

  async search(query, limit = 5) {
    const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const documents = await SafetyDocument.find({ isActive: true });
    const results = [];
    for (const doc of documents) {
      let score = 0;
      const contentLower = doc.content.toLowerCase();
      const titleLower = doc.title.toLowerCase();
      for (const kw of keywords) {
        if (titleLower.includes(kw)) score += 3;
        const matches = (contentLower.match(new RegExp(kw, 'g')) || []).length;
        score += matches;
      }
      if (score > 0) {
        const bestChunk = doc.chunks.reduce((best, chunk) => {
          let chunkScore = 0;
          for (const kw of keywords) {
            chunkScore += (chunk.text.toLowerCase().match(new RegExp(kw, 'g')) || []).length;
          }
          return chunkScore > best.score ? { text: chunk.text, score: chunkScore } : best;
        }, { text: '', score: 0 });
        results.push({ document: doc, score, relevantChunk: bestChunk.text || doc.content.substring(0, 500) });
      }
    }
    return results.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  async query(question) {
    const results = await this.search(question);
    const answer = await this.aiService.answerSafetyQuestion(question, results.map(r => ({
      title: r.document.title,
      content: r.relevantChunk,
      type: r.document.type,
    })));
    return {
      answer,
      sources: results.map(r => ({
        title: r.document.title,
        type: r.document.type,
        relevance: r.score,
        excerpt: r.relevantChunk.substring(0, 200),
      })),
    };
  }
}

export default RAGService;
