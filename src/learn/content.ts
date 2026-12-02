import { credits, example, scenario } from '../scenario'
import { quoteSale } from '../simulate/engine'
import type { Topic } from '../mentor/scripts'

export interface Lesson {
  id: string
  title: string
  minutes: number
  paragraphs: string[]
  example: string
  activity: { label: string; required: boolean }
  topic: Topic
}

interface Course {
  id: string
  title: string
  summary: string
  lessons: Lesson[]
}

const order = example.quantity * scenario.unitCost
const cashAfterOrder = scenario.startingCash - order
const sale = quoteSale(example)
const organic = quoteSale({ ...example, marketing: 0 })
const cashAfterSale = cashAfterOrder - example.marketing + sale.revenue

export const pathTitle = 'Run Your First T-Shirt Business'

export const courses: Course[] = [
  {
    id: 'stock-and-cash',
    title: 'Stock and cash',
    summary: 'Decide what to order and how much cash to keep available.',
    lessons: [
      {
        id: 'paying-for-stock', title: 'Paying for stock', minutes: 3, topic: 'stock',
        paragraphs: [
          'Available cash is money the business can spend now. When you place a supplier order, the cost comes out of that balance immediately. The shirts become available when the order arrives.',
          'To check affordability, multiply the number of shirts by the supplier’s unit cost and compare the total with the cash available.',
        ],
        example: 'With ' + credits(scenario.startingCash) + ', an order of ' + example.quantity + ' shirts at ' +
          credits(scenario.unitCost) + ' each costs ' + credits(order) + ' and leaves ' + credits(cashAfterOrder) + ' in cash.',
        activity: { label: 'How would you check whether a different order is affordable?', required: false },
      },
      {
        id: 'keeping-cash-available', title: 'Keep enough cash available', minutes: 3, topic: 'stock',
        paragraphs: [
          'Buying more stock gives you more to sell. It also uses cash that could pay for marketing or a later order. If demand is uncertain, a smaller order can give you room to adjust.',
          'Unsold shirts remain in inventory. You can offer them in a later session, but the cash you spent on them stays tied up until they sell.',
        ],
        example: 'Using all ' + credits(scenario.startingCash) + ' would buy ' +
          scenario.startingCash / scenario.unitCost + ' shirts and leave zero credits for marketing at the start of the first sales session.',
        activity: { label: 'How many shirts would you buy first, and how much cash would you keep? Explain your choice.', required: true },
      },
    ],
  },
  {
    id: 'pricing-and-profit',
    title: 'Pricing and profit',
    summary: 'Work out what a sale earns and follow the money through the business.',
    lessons: [
      {
        id: 'revenue-and-profit', title: 'From revenue to profit', minutes: 3, topic: 'price',
        paragraphs: [
          'Revenue is the number of shirts sold multiplied by the selling price. Cost of goods sold is the supplier cost of those sold shirts.',
          'To find session profit, subtract cost of goods sold and marketing spend from revenue. A session can make a loss even if it brings in sales.',
        ],
        example: 'Selling ' + sale.sold + ' shirts at ' + credits(example.price) + ' brings in ' + credits(sale.revenue) +
          '. Subtract ' + credits(sale.costOfGoods) + ' for the shirts sold and ' + credits(example.marketing) +
          ' for marketing to get ' + credits(sale.profit) + ' in session profit.',
        activity: { label: 'Which two costs would you subtract to work out session profit?', required: false },
      },
      {
        id: 'cash-and-profit', title: 'Follow the cash', minutes: 4, topic: 'price',
        paragraphs: [
          'Cash balance describes what you have available to spend. Session profit describes what one sales session earned after its costs.',
          'The cash left after a sale reflects your starting balance, the full supplier order, marketing spend and sales revenue. Only shirts actually sold count towards cost of goods sold.',
        ],
        example: 'After an ' + credits(order) + ' order and ' + credits(example.marketing) +
          ' in marketing, adding ' + credits(sale.revenue) + ' of revenue brings a starting balance of ' +
          credits(scenario.startingCash) + ' to ' + credits(cashAfterSale) + '. The session profit was ' + credits(sale.profit) + '.',
        activity: { label: 'Why are closing cash and session profit different in this example?', required: true },
      },
    ],
  },
  {
    id: 'marketing-and-sales',
    title: 'Marketing and sales',
    summary: 'Identify a customer and test how price and marketing affect sales.',
    lessons: [
      {
        id: 'finding-a-customer', title: 'Choose a target customer', minutes: 3, topic: 'marketing',
        paragraphs: [
          'A target customer is a particular group you want to reach. Think about when they would wear the shirt, what they value and where they discover products.',
          'Choose a budget you can afford to learn from. Start with a specific question, such as whether showing a shirt to local sports clubs generates interest.',
        ],
        example: 'A small budget of ' + credits(example.marketing) + ' is enough to compare with zero spend in Simulate. Its simplified model uses price and budget to estimate demand.',
        activity: { label: 'Name a target customer and one way you could reach them.', required: true },
      },
      {
        id: 'testing-marketing', title: 'Does extra demand pay?', minutes: 4, topic: 'marketing',
        paragraphs: [
          'Lower prices can attract more customers, while higher prices may increase the margin per sale. Marketing raises potential demand, with smaller gains as you spend more.',
          'Compare sessions using the same price and stock offer. Check how many extra shirts you sold and whether the extra margin covered the marketing spend. Selling out can limit the benefit of extra demand.',
        ],
        example: 'At ' + credits(example.price) + ' with ' + example.quantity + ' shirts offered, a zero budget earns ' +
          credits(organic.profit) + ' in profit. A budget of ' + credits(example.marketing) + ' earns ' +
          credits(sale.profit) + ' in profit, a gain of ' + credits(sale.profit - organic.profit) + '.',
        activity: { label: 'If both budgets sell out, what would you change or investigate before spending more?', required: true },
      },
    ],
  },
]

export const lessons = courses.flatMap((course) => course.lessons)

export function findLesson(id: string) {
  return lessons.find((lesson) => lesson.id === id)
}
