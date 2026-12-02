# Entrepreneurship learning app

## Purpose and scope

Help young adults learn an entrepreneurial concept, try it in a simulated business, reflect on the result and apply the lesson to their own venture. A visit of two to five minutes should be enough to resume a lesson, review an outcome or start an activity. A longer visit can include a course, a pricing comparison or a deeper reflection.

The mobile-first app has four destinations in its main navigation.

| Destination | What the learner can do |
| --- | --- |
| Dashboard | Continue learning, see course and path progress and review the business at a glance. |
| Learn | Browse the learning path and its courses, complete lessons and revisit earlier work. |
| Business Mentor | Explore decisions through a scripted coaching conversation. |
| Simulate | Buy stock, run sales sessions, review outcomes and reflect on decisions. |

The MVP runs in a browser and uses one learner profile on the current device. Browser testing can begin as soon as the first features are ready. Home-screen installation and the offline download are available in the finished MVP. The interface and documentation use British English. Account sign-in, a backend, cross-device synchronisation, facilitator reporting, multiplayer and live AI are deferred.

All three experiences use one small business that buys finished T-shirts from a supplier and sells them to customers. The fictional currency is credits. Sizes, colours, manufacturing, staffing, loans and taxes are deferred. Costs and calculations come from the [shared simulation rules](simulation.md). Label lesson exercises as practice with illustrative figures. The learner commits cash or stock only through a confirmed action in Simulate.

## Learn and Dashboard

The path **Run Your First T-Shirt Business** contains three courses in the order below. Each course has two short required lessons. Titles can be refined during content writing while stable identifiers preserve learners’ records.

| Course | Lesson 1 | Lesson 2 |
| --- | --- | --- |
| Stock and cash | Calculate a supplier order and check whether the business can afford it. | Choose how much stock to buy, explain the cash trade-off and account for unsold stock. |
| Pricing and profit | Work out revenue, cost of goods sold and profit from a sale. | Reconcile session profit and cash balance using a worked example. |
| Marketing and sales | Identify a target customer and choose a budget to reach them. | Compare how price and marketing affect demand and decide whether extra sales justify the spend. |

Learners can browse path and course details, start or resume lessons, move through the sequence with Previous and Next, and revisit completed lessons. Each lesson has an explicit completion action. When an activity or reflection is required, the learner must supply a valid response before completing the lesson. Drafts autosave, with visible saving, saved and failure states.

The Dashboard’s **Continue Learning** action opens the last visited lesson. For a new profile it opens the first lesson. Course progress counts completed required lessons in that course. Path progress counts completed required lessons across the path and also shows how many courses are complete. A course completes when all its required lessons are complete, and a path completes when all its required courses are complete. The completion date comes from the latest required completion timestamp. Revisiting an item keeps its original completion date. The Dashboard shows in-progress and completed items, completion dates and a business summary that links to Simulate.

## Business Mentor

Display **Business Mentor — AI chat demo** and the persistent notice **“This demo uses scripted responses. No live AI is connected.”** before the learner sends a message. Explain that the intended mentor is an AI chatbot and that the demo offers learning support with uncertain real-world outcomes. Explain that chats are stored in this browser on this device and that the demonstration uses local scripts to generate replies. The screen presents the exchange as an automated demo, with no suggestion of human monitoring or professional advice.

Offer these conversation starters.

- “Help me decide how much stock to buy.”
- “Help me think about my selling price.”
- “Was my marketing spend worthwhile?”

Learners can also enter from a lesson or sales result. Show the supplied lesson title or a clearly labelled result summary in the conversation. Distinguish participant and mentor messages visually and with accessible labels. Provide a labelled text field, Send and New Conversation actions, and a local history where learners can reopen or delete conversations.

Scripted follow-ups should ask supportive questions about assumptions and trade-offs and help the learner identify one thing to investigate or try. For unsupported text, explain the limited responses and offer a supported topic. Keep replies and context read-only with respect to course completion, business resources and results. The complete demonstration works after the offline download.

## Simulate

The learner reviews cash, available stock, reserved stock and active activities. The first decision is a stock order. Show unit cost, total cost and duration before confirmation. Once stock arrives, the learner can offer a quantity at a chosen selling price with a marketing budget, including zero. Preview the stock and cash commitments and how long the session will take.

On return, **While you were away** highlights newly resolved activities. A sales result shows units sold, revenue, cost of goods sold, marketing cost, session profit, remaining stock and cash. The decision history records inputs, results and plain-language explanations. A pricing comparison lets the learner explore the effect of another price on the same stock offer and budget before committing resources. Results are outputs of a simplified learning model.

While activities run, learners can open related lessons, compare prices or write an optional reflection. Result prompts include “What would you change next time?” and “How could you test this in your own venture?” Learners can open Business Mentor from a result and see which decision they are discussing.

Use visible goals and a small set of milestone badges for business actions and learning habits. First delivery, first sale, trying a different price or budget, and reflecting on a decision are proposed milestones. Keep these badges distinct from course completion and performance measures such as cash and session profit. The business only moves during activities the learner starts. When cash and stock are exhausted, a confirmed business restart provides a way forward and preserves learning records and chats.

## Mobile, offline and local saves

- Design for 360px and 390px phones without horizontal scrolling. Adapt to wider screens, portrait and landscape, and safe areas. Keep chat and forms usable with the on-screen keyboard open.
- Use readable text, comfortable touch targets, labelled controls, accessible contrast, keyboard navigation and visible focus. Provide useful loading, empty, error and offline states.
- Offer one **Download for offline use** action for the core lessons, activities, scripted chats and gameplay. Indicate which content is available offline. Provide home-screen installation guidance and a clear status if either download or local saving fails.
- Save draft work across navigation. Preserve committed learner data across refreshes, reopening and compatible application updates. Explain that clearing browser storage can erase both saved work and downloaded content.

## Acceptance criteria

| Area | Acceptance check |
| --- | --- |
| Learning | Complete a lesson after meeting its requirements and see course and path progress update. Complete all three courses and confirm that they and the path appear on the Dashboard with dates. Reopen the app and verify that responses, dates and the resume position are intact. |
| Business Mentor | See the demo label and disclosure before sending a message. Follow a supported branch and send unsupported text to check the fallback. Reopen and delete a saved conversation. Verify that chat stays local and leaves course and business records alone. |
| Simulation | Complete a stock purchase and a sales cycle. Check commitments, unsold returns and the worked-example figures. Leave while a timer runs and return to its result. Refresh again and verify that resources and results remain consistent. Use a lesson or reflection while an activity is running. Confirm a reset and verify that learning and chat records are preserved. |
| Integration | Move from a lesson to a relevant decision and from a result to a reflection or contextual mentor conversation. Check agreement between lesson figures and the simulation. Navigate away from a draft and return to it. Apply a compatible update with learner records present. |
| Offline and mobile | Download the core experience on the production build, go offline, reopen it and use Learn, Business Mentor and Simulate. Verify responsive layout and keyboard operation. Record real-device installation, standalone launch and offline relaunch results separately. |

See the [implementation plan](plan.md) for milestone checks and the [simulation rules](simulation.md) for calculations and timings.
