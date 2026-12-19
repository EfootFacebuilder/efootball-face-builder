import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ToastProvider } from '@/components/ui/Toast'
import { ProjectsProvider } from '@/lib/projects-context'
import Dashboard from '@/pages/Dashboard'
import NewProject from '@/pages/NewProject'
import NotFound from '@/pages/NotFound'
import ProjectPage from '@/pages/ProjectPage'
import Projects from '@/pages/Projects'
import Settings from '@/pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ProjectsProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="new" element={<NewProject />} />
              <Route path="projects" element={<Projects />} />
              <Route path="project/:id" element={<ProjectPage />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ProjectsProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
