import { MessageCircleQuestionIcon } from 'lucide-svelte'

export type Faq = { question: string; answer: string }

export const faq = {
  eyebrow: { icon: MessageCircleQuestionIcon, lead: 'Questions', emphasis: 'Answered' },
  title: 'Questions & Answers',
  description: 'What Kaos Digital offers and how we work with local businesses.',
  contact: {
    title: 'Still have a question?',
    action: { label: 'Contact Us', href: 'mailto:hello@kaosnet.org' },
  },
  items: [
    {
      question: 'What does Kaos Digital do?',
      answer:
        'We build and automate the systems local businesses need to run online - websites, booking, AI chat, and review management - all in one place.',
    },
    {
      question: 'Who is this for?',
      answer:
        'Local businesses that want to move faster online without juggling multiple tools and vendors. We handle setup, integration, and ongoing optimization.',
    },
    {
      question: 'Do you just build a website and leave?',
      answer:
        'No. We stay - helping you automate operations, reduce manual work, and grow revenue with hands-on consulting, training, and ongoing optimization.',
    },
    {
      question: 'What does the AI chatbot do?',
      answer:
        'It provides 24/7 customer support trained on your business. It answers questions, captures leads, and books appointments.',
    },
    {
      question: 'How do I get started?',
      answer:
        "Book a free consultation. We'll audit your current setup and show you exactly what to automate first.",
    },
  ] satisfies Faq[],
}
