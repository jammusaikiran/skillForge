import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, Brain, Code2, MessageSquare, Target } from "lucide-react";

const tracks = [
  {
    id: 1,
    label: "Languages",
    path: "/languages",
    total: 12,
    topics: [
      { label: "C", path: "/topics/c" },
      { label: "C++", path: "/topics/cplusplus" },
      { label: "Java", path: "/topics/java" },
      { label: "JavaScript", path: "/topics/javascript" },
      { label: "Python", path: "/topics/python" },
      { label: "TypeScript", path: "/topics/typescript" },
    ],
  },
  {
    id: 2,
    label: "Frontend",
    path: "/frontend",
    total: 6,
    topics: [
      { label: "HTML", path: "/topics/html" },
      { label: "CSS", path: "/topics/css" },
      { label: "JAVASCRIPT", path: "/topics/javascriptDev" },
      { label: "REACT.JS", path: "/topics/react-js" },
      { label: "NEXT.JS", path: "/topics/next-js" },
      { label: "TAILWIND.CSS", path: "/topics/tailwind-css" },
    ],
  },
  {
    id: 3,
    label: "Backend",
    path: "/backend",
    total: 6,
    topics: [
      { label: "Flask", path: "/topics/flask" },
      { label: "Django", path: "/topics/django" },
      { label: "Node.js", path: "/topics/node-js" },
      { label: "Express.js", path: "/topics/express-js" },
      { label: "Spring Boot", path: "/topics/spring-boot" },
      { label: "FastAPI", path: "/topics/fastapi" },
    ],
  },
  {
    id: 4,
    label: "Machine Learning",
    path: "/topics/machine Learning",
    total: 16,
    topics: [
      { label: "Introduction to Machine Learning", path: "/content/machine Learning/introduction/4/content" },
      { label: "Data Preprocessing", path: "/content/machine Learning/data-preprocessing/4/content" },
      { label: "Linear Regression", path: "/content/machine Learning/linear-regression/4/content" },
      { label: "Model Evaluation", path: "/content/machine Learning/model-evaluation/4/content" },
    ],
  },
  {
    id: 5,
    label: "Aptitude",
    path: "/topics/aptitude",
    total: 34,
    topics: [
      { label: "Percentage", path: "/content/aptitude/percentage/5/content" },
      { label: "Time and Work", path: "/content/aptitude/time-and-work/5/content" },
      { label: "Profit and Loss", path: "/content/aptitude/profit-and-loss/5/content" },
      { label: "Probability", path: "/content/aptitude/probability/5/content" },
    ],
  },
];

const getTrackProgress = (track, badges) => {
  const badge = badges.find((item) => item.id === track.id);
  const completed = Math.min(badge?.count || 0, track.total);

  return {
    ...track,
    completed,
    percent: Math.min(Math.round((completed / track.total) * 100), 100),
  };
};

const getNextTopic = (track, completedTasks) => {
  return (
    track.topics.find((topic) => !completedTasks.includes(`${track.label}-${topic.label}`)) ||
    track.topics[0]
  );
};

const LearningPath = ({ badges = [], tasks = [] }) => {
  const completedTasks = Array.isArray(tasks) ? tasks : [];
  const trackProgress = tracks
    .map((track) => getTrackProgress(track, badges))
    .sort((a, b) => a.percent - b.percent);

  const focusTrack = trackProgress.find((track) => track.percent < 100) || trackProgress[0];
  const nextTopic = getNextTopic(focusTrack, completedTasks);
  const readiness = Math.round(
    trackProgress.reduce((total, track) => total + track.percent, 0) / trackProgress.length
  );
  const weakAreas = trackProgress.slice(0, 3);

  const recommendations = [
    {
      title: `Continue ${nextTopic.label}`,
      detail: `Build momentum in ${focusTrack.label}, your current lowest-progress area.`,
      path: nextTopic.path,
      icon: BookOpen,
    },
    {
      title: `Retake a ${focusTrack.label} quiz`,
      detail: "Aim for a perfect score to convert the topic into durable progress.",
      path: focusTrack.path,
      icon: Target,
    },
    {
      title: "Practice in CodePlay",
      detail: "Write a small example from the same topic before moving on.",
      path: "/codePlay",
      icon: Code2,
    },
    {
      title: "Run an interview drill",
      detail: `Use ${nextTopic.label} as the topic and explain your answer out loud.`,
      path: "/interviewBot",
      icon: MessageSquare,
    },
  ];

  return (
    <section className="mx-auto w-11/12 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div className="rounded-md border bg-white p-5 shadow-sm lg:w-1/3">
          <div className="flex items-center gap-2">
            <Brain size={22} />
            <h2 className="text-2xl font-semibold">Learning Path</h2>
          </div>
          <p className="mt-3 text-sm text-gray-600">
            Your current readiness is based on completed topic badges across the main tracks.
          </p>
          <div className="mt-6">
            <p className="text-5xl font-bold">{readiness}%</p>
            <p className="mt-1 text-sm text-gray-600">overall readiness</p>
          </div>
          <div className="mt-5 space-y-3">
            {weakAreas.map((track) => (
              <div key={track.id}>
                <div className="flex justify-between text-sm">
                  <span>{track.label}</span>
                  <span>{track.percent}%</span>
                </div>
                <div className="mt-1 h-2 rounded bg-gray-200">
                  <div
                    className="h-2 rounded bg-black"
                    style={{ width: `${track.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 lg:w-2/3 lg:grid-cols-2">
          {recommendations.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={item.path}
                className="rounded-md border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-md bg-gray-100 p-2">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm text-gray-600">{item.detail}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default LearningPath;
