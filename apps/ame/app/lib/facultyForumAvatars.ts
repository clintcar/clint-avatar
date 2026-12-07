// Shared scenario configuration; both modalities use the same LiveAvatar identities and contexts.
export const FACULTY_FORUM_AVATARS = [
  {
    "id": "faculty-forum-melissa-torres",
    "name": "Melissa Torres",
    "kicker": "Business services professional",
    "avatarId": "c57612d6-f596-4fb4-affe-777514ac9faa",
    "contextId": "b81426e0-b0d3-46d6-a134-bbde18def2b7",
    "scenario": "Melissa Torres is a business services professional on your team who is known for keeping complex operations running smoothly. However, she has a history of being resistant to new ideas or process changes. You have recently hired a bundle of new staff members who have expertise in enhancing operational efficiencies utilizing artificial intelligence and are eager to implement them. However, they report to you that Melissa is serving as a road block to implementing the proposed changes. You meet with Melissa to discuss the situation and share with her how the new staff members are perceiving her actions.",
    "title": "Melissa Torres",
    "previewImage": "/api/avatar-preview?avatar_id=c57612d6-f596-4fb4-affe-777514ac9faa"
  },
  {
    "id": "faculty-forum-michael-reynolds",
    "name": "Michael Reynolds",
    "kicker": "Nurse manager",
    "avatarId": "d520dbe9-1890-4121-a232-8fdf7b0fbc73",
    "contextId": "93a5b4ad-a27f-4d88-b8d7-ffd367ebdab4",
    "scenario": "Michael Reynolds, a nurse manager overseeing several inpatient units, was required by his hospital to participate in a 360-degree leadership assessment as part of a succession-planning initiative to identify future leaders. You are assigned to meet with him and walk through his 360 feedback report. The feedback report reveals concerns about communication and staff engagement, suggesting that Michael frequently fails to share information in a timely way with staff and does not make efforts to involve the staff in important team decisions.",
    "title": "Michael Reynolds",
    "previewImage": "/api/avatar-preview?avatar_id=d520dbe9-1890-4121-a232-8fdf7b0fbc73"
  },
  {
    "id": "faculty-forum-elena-martinez",
    "name": "Dr. Elena Martinez",
    "kicker": "Faculty educator",
    "avatarId": "f71282fe-33d3-4098-9aaa-21cd0f4894c1",
    "contextId": "bd1261d2-867a-4e95-bf13-79d41f55898f",
    "scenario": "You meet with Dr. Elena Martinez, an accomplished peer of yours, to review her mid-year teaching evaluations from residents. In the report, residents report that her teaching style can feel intimidating and that learners are hesitant to ask questions during rounds. You are unsure how she will react to this feedback.",
    "title": "Dr. Elena Martinez",
    "previewImage": "/api/avatar-preview?avatar_id=f71282fe-33d3-4098-9aaa-21cd0f4894c1"
  },
  {
    "id": "faculty-forum-robert-kim",
    "name": "Robert Kim",
    "kicker": "Director of Finance",
    "avatarId": "9dfc4ec8-59a4-4b79-b831-22ecc861e529",
    "contextId": "8cb446c4-e097-4cc8-a69a-ebba43bf8b39",
    "scenario": "You receive feedback from a number of faculty about Robert Kim, the Director of Finance for your team. Robert is responsible for determining how to spend your team’s innovation funds. Several faculty inform you that while he provides clear expectations and strong fiscal oversight, he can be difficult to approach with early-stage ideas because he often focuses immediately on risks and budget constraints.",
    "title": "Robert Kim",
    "previewImage": "/api/avatar-preview?avatar_id=9dfc4ec8-59a4-4b79-b831-22ecc861e529"
  },
  {
    "id": "faculty-forum-jasmine-patel",
    "name": "Jasmine Patel",
    "kicker": "Events coordinator",
    "avatarId": "e2336732-dc9b-4c90-8a91-3d80f4b8dd13",
    "contextId": "d1d7c6e0-d251-46a5-ac25-37e0f6fc9060",
    "scenario": "You are meeting with Jasmine Patel, who is a recently-hired events coordinator on your team who is responsible for managing several major conferences and recognition events throughout the year. After observing her performance across multiple events, you and others on the team notice a pattern of poor delegation and communication during high-pressure periods. While all of the events were well-executed successes, Jasmine clearly gets overwhelmed in the final moments of putting the events together and has been observed to be short with other team members, frustrated when others ask her questions about how they can help, and ultimately ends up doing most of the last-minute details on her own.",
    "title": "Jasmine Patel",
    "previewImage": "/api/avatar-preview?avatar_id=e2336732-dc9b-4c90-8a91-3d80f4b8dd13"
  }
];
export const FACULTY_FORUM_ALL = FACULTY_FORUM_AVATARS.flatMap(avatar => [avatar, {...avatar, id: avatar.id + "-voice-only"}]);
