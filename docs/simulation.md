# T-shirt business simulation

## Scenario and defaults

The learner buys finished T-shirts from a single supplier and sells them to customers. All prices and balances use whole credits. The table gives the first-release defaults for the shared scenario configuration. The worked examples, mentor scripts and simulation use these values.

| Setting | Value |
| --- | ---: |
| Starting cash | 100 credits |
| Starting available stock | 0 shirts |
| Starting reserved stock | 0 shirts |
| Supplier cost | 4 credits per shirt |
| Delivery duration | 30 seconds |
| Sales session duration | 60 seconds |
| Reference selling price | 10 credits |
| Demand at the reference price and zero marketing | 16 shirts |
| Change in demand per credit of price increase | 2 fewer shirts |

The activity durations let a learner complete a stock and sales cycle in one short visit. The model uses local device time. Business changes come from explicitly started activities. Time between activities has no cost, and there are no penalties for absence.

## Buy stock

1. Choose a positive whole number of shirts. Show the unit cost, total cost and delivery duration before confirmation.
2. Total purchase cost equals quantity multiplied by supplier unit cost. Check available cash and the delivery slot at confirmation. One delivery and one sales session can be active together.
3. Deduct the full cost and save the order and finish time together. Ordered stock becomes available when the delivery resolves.

## Run a sales session

1. Choose a positive whole number of shirts from available stock, a positive whole-credit selling price and a non-negative whole-credit marketing budget. Show the stock commitment, marketing cost and session duration before confirmation.
2. Check available stock, available cash and the sales session slot at confirmation. Move the offered stock into reserved stock and deduct the marketing spend when the session starts.
3. At resolution, remove the sold units from reserved inventory, return unsold units to available stock and credit the revenue. Record the cash, stock and result figures at that point in the history.

### Demand and sales

| Measure | Calculation |
| --- | --- |
| Price-based demand | `16 + 2 × (10 − selling price)` |
| Extra demand from marketing | `floor(2 × √marketing budget)` |
| Potential demand | The larger of zero and the sum of price-based and marketing demand. |
| Units sold | The smaller of potential demand and the stock offered. |
| Unsold units | Stock offered minus units sold. |

`floor` rounds down to a whole shirt. Budgets of 0, 4, 9 and 16 credits increase potential demand by 0, 4, 6 and 8 shirts respectively. At those budgets, adding two shirts to demand costs 5 credits after the first four shirts and 7 credits for the next two. Extra demand turns into sales while there is stock left to sell. An identical set of inputs produces an identical sales result. Target-customer choices are explored in lessons and reflections. The calculation uses price and marketing spend as its demand inputs.

### Cash and profit

| Measure | Calculation |
| --- | --- |
| Revenue | Units sold × selling price |
| Cost of goods sold | Units sold × supplier unit cost |
| Session profit | Revenue − cost of goods sold − marketing spend |
| Cash change at session start | Subtract the marketing spend. |
| Cash change at session finish | Add the revenue. |

The stock purchase already reduced cash when the order was placed. Cost of goods sold measures the purchase cost of the shirts sold in the session. Unsold shirts still belong to the business. Show revenue, cost of goods sold, marketing cost and profit alongside the resulting cash and stock balances. Profit can be negative. A learner can compare prices at the same stock and budget and see how stock limits affect the result before committing.

## Timers, storage and recovery

- Save a unique activity ID, type, start and finish timestamps, committed inputs, applicable rule values and pending or resolved status. Use the saved rule values to settle an activity that is still in progress during an update.
- Resolve due activities when the app opens, regains focus or reaches a finish time while visible. Check for due activities before accepting a new commitment. Settle in ascending finish-time order, with the delivery first if it and a sales session finish at the same time. A countdown uses device time to show how long remains.
- Read state inside the write transaction. Save the balance changes, history result and resolved status together. Repeat attempts for a resolved ID return the existing outcome. A failed transaction leaves the activity available for retry.
- Highlight newly settled activities in **While you were away** until the learner views or dismisses them. Keep the results in decision history after acknowledgement. Record optional reflections and earned milestones with the business.
- When cash is below the supplier cost of one shirt and the business has no available stock or active activity, offer a confirmed restart. A reset creates a fresh business run, clearing its activities, history, milestones and reflections. Reject stale writes from the previous run. Lesson records and saved mentor conversations remain available.

## Worked examples

### 1. Buy stock and keep some cash

Start with 100 credits and buy 20 shirts. The order costs `20 × 4 = 80` credits, leaving **20 credits in cash**. After 30 seconds, the delivery adds **20 available shirts**. A 25-shirt order would use all 100 credits, so the learner would start their first sales session with a zero marketing budget.

### 2. Run a sale with marketing

Offer those 20 shirts at 12 credits each with 4 credits of marketing. At the start, cash falls to **16 credits** and all 20 shirts move to reserved stock. At the end of 60 seconds, price-based demand is `16 + 2 × (10 − 12) = 12` and marketing adds four. The session sells **16 shirts** and returns **4 shirts** to available stock.

| Result | Calculation | Total |
| --- | --- | ---: |
| Revenue | `16 × 12` | 192 credits |
| Cost of goods sold | `16 × 4` | 64 credits |
| Marketing cost | Budget committed at the start | 4 credits |
| Session profit | `192 − 64 − 4` | 124 credits |
| Closing cash | `100 − 80 − 4 + 192` | 208 credits |

### 3. Decide whether marketing pays

With the same 20 shirts and a selling price of 12 credits, spending zero on marketing sells 12 shirts and earns `144 − 48 = 96` credits in session profit. Spending 4 credits sells four extra shirts at an 8-credit margin each before marketing. After paying for marketing, session profit grows by `4 × 8 − 4 = 28` credits. If only 12 shirts were offered, both budgets would sell 12 shirts and the 4-credit budget would reduce profit by 4 credits.

These examples describe a deterministic learning model. Use them to discuss trade-offs and identify assumptions to test in a real venture.
