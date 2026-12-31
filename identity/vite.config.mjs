// Pre-bundle the tracker icon dependency so opening a report cannot reload the dev session.
export default { optimizeDeps: { include: ["lucide-react"] } };
