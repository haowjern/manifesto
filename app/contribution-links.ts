import { repository as projectRepository } from '../package.json';

export function contributionLinks() {
  const repository = process.env.TRACKER_REPOSITORY ?? process.env.GITHUB_REPOSITORY;
  if (repository && !/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    throw new Error('TRACKER_REPOSITORY must use the GitHub owner/repo format.');
  }

  const github = repository ? `https://github.com/${repository}` : projectRepository.url.replace(/\.git$/, '');
  return { github, evidence: `${github}/issues/new?template=evidence.yml` };
}
