import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Clock, Search } from "lucide-react";
import { fetchCatalog, fetchOverview, type Catalog, type Overview, type PublicCourse } from "../services/publicCatalog";

function CoursePreview({ course, role }: { course: PublicCourse; role?: string }) {
  const [expanded, setExpanded] = useState(false);
  const fallback = "/course-placeholder.svg";
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg">
    <img loading="lazy" src={course.thumbnail || fallback} alt="" className="aspect-video w-full bg-indigo-50 object-cover"
      onError={event => { if (event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback; }}/>
    <div className="flex flex-1 flex-col gap-3 p-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-700">
        <span className="rounded-full bg-indigo-50 px-3 py-1">{course.category}</span>
        <span className="capitalize">{course.difficulty}</span>
        {course.duration > 0 && <span className="inline-flex items-center gap-1 text-slate-600"><Clock size={14}/>{course.duration} min</span>}
      </div>
      <h3 className="text-lg leading-snug font-bold">{course.title}</h3>
      {course.instructor?.name && <p className="text-xs font-medium text-slate-600">By {course.instructor.name}</p>}
      <p className={`mb-auto text-sm leading-6 text-slate-600 ${expanded ? "whitespace-pre-line" : "line-clamp-3"}`}>{expanded ? course.description : course.shortDescription || course.description}</p>
      {role === "student" ? <a className="ls-text-link" href={`/student/courses/${course._id}`}>View course <ArrowRight size={16}/></a> :
        <button className="flex min-h-11 items-center gap-2 text-left text-indigo-700" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <BookOpen size={17}/>{expanded ? "Close overview" : "View course"}
        </button>}
      {expanded && !role && <a className="ls-button ls-button-primary" href="/login">Sign in to enroll</a>}
    </div>
  </article>;
}

export default function PublicCatalog({ role }: { role?: string }) {
  const [overview, setOverview] = useState<Overview>();
  const [overviewFailed, setOverviewFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState({ search: "", category: "", page: 1, limit: 3 });
  const [result, setResult] = useState<Catalog | null>();
  function change(values: Partial<typeof query>) {
    setResult(undefined);
    if (values.page && values.page !== query.page) document.getElementById("catalog-title")?.scrollIntoView();
    setQuery(prev => ({ ...prev, page: 1, ...values }));
  }
  useEffect(() => {
    const controller = new AbortController();
    fetchOverview(controller.signal).then(data => {
      if (!controller.signal.aborted) setOverview(data);
    }).catch(() => { if (!controller.signal.aborted) setOverviewFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetchCatalog(query, controller.signal).then(data => {
        if (!controller.signal.aborted) setResult(data);
      }).catch(() => { if (!controller.signal.aborted) setResult(null); });
    }, query.search ? 300 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  return <section id="courses" className="mx-auto w-[min(1120px,calc(100%-2rem))] py-14 sm:py-20" aria-labelledby="catalog-title">
    {overview && <dl className="mb-16 grid grid-cols-2 gap-6 rounded-3xl border border-indigo-100 bg-linear-to-r from-indigo-50 to-cyan-50 px-4 py-8 text-center sm:grid-cols-4">
      {Object.entries({ "Published courses": overview.courses, "Registered students": overview.students, "Instructors": overview.instructors, "Course completions": overview.completions }).map(([label,count]) =>
        <div key={label} className="flex flex-col-reverse gap-1"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-3xl font-bold tracking-tight text-indigo-700">{count.toLocaleString()}</dd></div>)}
    </dl>}
    <div className="ls-section-heading"><span className="ls-section-kicker">Course catalog</span><h2 id="catalog-title">Explore <span>courses</span></h2></div>
    <div className="mx-auto mb-7 flex max-w-3xl flex-col gap-3 sm:flex-row">
      <label className="relative flex-1"><Search size={18} className="absolute top-3.5 left-4 text-slate-400"/>
        <input type="search" aria-label="Search course titles" maxLength={100} value={query.search} onChange={e => change({search:e.target.value})} placeholder="Search course titles" className="h-12 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-11"/>
      </label>
      <select aria-label="Course category" className="h-12 min-w-0 rounded-xl border border-slate-300 bg-white px-4 sm:max-w-64" value={query.category} onChange={e => change({category:e.target.value})}>
        <option value="">All categories</option>{overview?.categories.map(c => <option key={c}>{c}</option>)}
      </select>
    </div>
    {overviewFailed && <p role="alert" className="mb-5 text-center text-sm">Statistics and categories unavailable. <button className="text-indigo-700 underline" onClick={() => {setOverviewFailed(false); setAttempt(n=>n+1);}}>Retry overview</button></p>}
    <div aria-live="polite" className="text-center text-sm text-slate-600">
      {result === undefined ? "Loading courses…" : result === null ? <>Courses could not be loaded. <button className="text-indigo-700 underline" onClick={() => change({page:query.page})}>Retry courses</button></> :
        result.data.length === 0 ? <>{query.category || query.search || query.page > 1 ? <>No matching courses. <button className="text-indigo-700 underline" onClick={() => change({search:"",category:""})}>Clear filters</button></> : "No courses have been published yet."}</> :
        <span className="sr-only">{result.pagination.total} courses found</span>}
    </div>
    {result && <>
      <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">{result.data.map(c => <CoursePreview key={c._id} course={c} role={role}/>)}</div>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
        {query.limit === 3 && !query.search && !query.category && result.pagination.total > 3 ?
          <button className="ls-button ls-button-secondary" onClick={() => change({limit:12,search:"",category:""})}>View all courses <ArrowRight size={16}/></button> :
          result.pagination.totalPages > 1 && <>
            <button className="ls-button ls-button-secondary disabled:opacity-50" disabled={query.page===1} onClick={() => change({page:query.page-1})}>Previous</button>
            {query.page} / {result.pagination.totalPages}
            <button className="ls-button ls-button-secondary disabled:opacity-50" disabled={query.page>=result.pagination.totalPages} onClick={() => change({page:query.page+1})}>Next</button>
          </>}
        {role === "student" && <a className="ls-text-link" href="/student/courses">Open student catalog <ArrowRight size={16}/></a>}
      </div>
    </>}
  </section>;
}
