import { BookOpen } from "lucide-react";

function WelcomeBanner() {
  const user = sessionStorage.getItem("user");
  let name = "Learner";

  if (user) {
    try {
      const parsedUser = JSON.parse(user) as { name?: string };
      name = parsedUser.name?.trim() || name;
    } catch {
      // Keep the default greeting when stored user data is invalid.
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 px-6 py-8 text-white shadow-sm sm:px-8 sm:py-10">
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-white/15 p-3">
          <BookOpen size={25} aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-medium text-indigo-100">Your learning space</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {name}!</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">
            Keep building your skills. Pick up a course and make progress today.
          </p>
        </div>
      </div>
    </section>
  );
}

export default WelcomeBanner;
