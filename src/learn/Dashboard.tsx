import { ArrowRight, BookOpen, Check, CircleHelp, Layers3, MessageCircle, Package, Shirt, Wallet } from 'lucide-react'
import { credits, shortDate } from '../scenario'
import { courses, findLesson, lessons, pathTitle } from './content'
import { getProgress } from './progress'
import type { Learning } from './progress'
import type { Business } from '../simulate/engine'
import { ActionLink, Heading, ProgressBar } from '../app/ui'

const courseIcons = [Package, Wallet, Layers3]

export function Dashboard({ learning, business }: { learning: Learning; business: Business }) {
  const progress = getProgress(learning, lessons)
  const resume = findLesson(learning.lastLesson ?? '') ?? lessons[0]
  const completedCourses = courses.filter((course) => getProgress(learning, course.lessons).completedAt !== undefined)
  const activeCourses = courses.filter((course) => !completedCourses.includes(course)
    && course.lessons.some(({ id }) => learning.visited.includes(id)))

  return <>
    <Heading title="Dashboard">
      Pick up your learning or make your next business decision.
    </Heading>

    <section aria-labelledby="path-title" className="hero">
      <div className="hero-content">
        <span className="hero-label"><BookOpen size={16} aria-hidden="true" /> Learning path</span>
        <h2 id="path-title">{pathTitle}</h2>
        <p>Learn the essentials of stock, pricing and marketing, then put them to the test.</p>
        <div className="hero-progress">
          <div><span>{progress.count} of {progress.total} lessons complete</span>
            <span>{Math.round(progress.count / progress.total * 100)}%</span></div>
          <ProgressBar {...progress} label="Learning path progress" />
        </div>
        <div className="hero-actions">
          <ActionLink href={'#/learn/lesson/' + resume.id}>Continue Learning</ActionLink>
          <a href="#/learn" className="hero-link">View learning path</a>
        </div>
      </div>
      <img src="/images/workshop.jpg" alt="" width="1100" height="619" className="hero-image" />
    </section>

    <div className="dashboard-grid">
      <section className="card business-card" aria-labelledby="business-title">
        <div className="card-heading">
          <span className="tile-icon"><Shirt size={21} aria-hidden="true" /></span>
          <div><h2 id="business-title">Your T-shirt business</h2><p>Business simulation</p></div>
        </div>
        <dl className="metrics">
          <div><dt>Cash</dt><dd>{credits(business.cash)}</dd></div>
          <div><dt>Available stock</dt><dd>{business.available} shirts</dd></div>
          <div><dt>Active activities</dt><dd>{business.pending.length}</dd></div>
        </dl>
        {business.history.some(({ reviewed }) => !reviewed) && <p className="business-notice">New results to review</p>}
        <a className="text-action" href="#/simulate">Open simulation <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
      <section className="card mentor-card" aria-labelledby="mentor-title">
        <div className="card-heading">
          <span className="tile-icon"><MessageCircle size={21} aria-hidden="true" /></span>
          <div><h2 id="mentor-title">Business Mentor</h2><p>AI chat demo</p></div>
        </div>
        <p>Talk through a stock, pricing or marketing decision with a scripted coach.</p>
        <a className="text-action" href="#/mentor">Open mentor <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
    </div>

    <section className="course-section" aria-labelledby="course-heading">
      <div className="section-heading">
        <h2 id="course-heading">Your courses</h2>
        <a href="#/learn" className="text-action">View path <ArrowRight size={17} aria-hidden="true" /></a>
      </div>
      <div className="course-grid">
        {courses.map((course, index) => {
          const Icon = courseIcons[index]
          const courseProgress = getProgress(learning, course.lessons)
          return <article className="card course-card" key={course.id}>
            <div className="card-heading">
              <span className="tile-icon"><Icon size={20} aria-hidden="true" /></span>
              <h3><a href={'#/learn/course/' + course.id}>{course.title}</a></h3>
            </div>
            <ProgressBar {...courseProgress} label={course.title + ' progress'} />
            <p className="muted">{courseProgress.completedAt !== undefined
              ? 'Completed ' + shortDate(courseProgress.completedAt)
              : (activeCourses.includes(course) ? 'In progress · ' : '') + courseProgress.count + ' of ' + courseProgress.total + ' lessons complete'}</p>
          </article>
        })}
      </div>
      {learning.visited.length > 0 && progress.completedAt === undefined && <p className="status-line"><BookOpen size={17} aria-hidden="true" />
        {pathTitle} in progress · {completedCourses.length} of {courses.length} courses complete
      </p>}
      {progress.completedAt !== undefined && <p className="status-line"><Check size={17} aria-hidden="true" />
        {pathTitle} completed {shortDate(progress.completedAt)}
      </p>}
      {progress.count === 0 && !learning.visited.length && <p className="status-line muted"><CircleHelp size={17} aria-hidden="true" />
        Start your first lesson to track path progress here.
      </p>}
    </section>
  </>
}
