import readmeContent from '../README.md?raw';
import { ReadmeViewer } from './components/ReadmeViewer';

export function App() {
  return <ReadmeViewer markdown={readmeContent} fileName="README.md" />;
}

export default App;
