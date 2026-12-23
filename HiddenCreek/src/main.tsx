import {createRoot} from 'react-dom/client'
import Rider from './Rider'
import Owner from './Owner'
const App=location.pathname.startsWith('/owner')?Owner:Rider
createRoot(document.getElementById('app')!).render(<App/>)
