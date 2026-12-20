// Worker entrypoint for Sites. PromptFit is a static app, so serve files from the assets binding.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
