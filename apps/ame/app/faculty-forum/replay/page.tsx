import {FacultyForumReplay} from "../../../src/components/FacultyForumReplay";
export const metadata={title:"Faculty Forum — Import transcript",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{scenario?:string}>}){
  const params=await searchParams;
  return <FacultyForumReplay initialScenario={typeof params.scenario==="string"?params.scenario:""}/>;
}
