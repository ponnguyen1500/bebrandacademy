// Prepared public content from the supplied Talkshow sheet.
// sourceCells refer to the original sheet snapshot; source.userOverrides records
// later direct user corrections. Internal briefs are excluded.
export const talkshowContent = {
  "source": {
    "url": "https://docs.google.com/spreadsheets/d/1ptbDC3wQjYePqZsAUWxHTE4umDADwebu0Ah6VdfRcZw/edit",
    "sheet": "Talkshow 5 buổi",
    "readRange": "A1:J60",
    "snapshotDate": "2026-12-03",
    "primaryContentColumn": "E",
    "userOverrides": [
      {
        "date": "2026-12-04",
        "source": "Yêu cầu chỉnh sửa trực tiếp của Pon Nguyễn",
        "fields": [
          "audience.*.reason",
          "audience.audience-3.needs",
          "sessions.04.title",
          "pricing.introduction",
          "pricing.options.series"
        ]
      }
    ]
  },
  "series": {
    "title": "Branding & Performance Foundation",
    "kicker": "1st series Talkshow",
    "label": "Chuỗi Talkshow 5 buổi",
    "introduction": [
      "Có những lầm tưởng rất cơ bản nhưng nhiều người mắc phải trong Marketing là Branding và Performance là hai hoạt động tách biệt và vận hành một cách độc lập. Nhưng trên thực tế, để đánh giá đúng hiệu quả của một chiến lược Marketing ta cần hiểu rõ cách hai lĩnh vực này vận hành, bổ trợ và cùng tạo ra giá trị cho thương hiệu.",
      "Branding & Performance Foundation là chuỗi Talkshow gồm 5 buổi, được xây dựng nhằm hệ thống hóa kiến thức từ cơ bản đến chuyên môn nhằm mở rộng góc nhìn và giúp người tham gia tiếp cận những phương pháp ứng dụng trong môi trường thực tế."
    ],
    "image": {
      "label": "Key visual chuỗi Talkshow",
      "ratio": "4:3",
      "src": "/images/talkshow/series-key-visual.png",
      "alt": "Key visual chuỗi Talkshow Branding & Performance Foundation với hành trình 5 buổi.",
      "width": 1500,
      "height": 1125,
      "sourceCells": [
        "D2"
      ]
    },
    "sourceCells": [
      "E2"
    ]
  },
  "audience": [
    {
      "id": "audience-1",
      "title": "Brander/Marketer trẻ",
      "needs": "Dành cho các bạn newbie hoặc các bạn trẻ đã có một khoảng thời gian làm việc trong vị trí Branding/Performance nói riêng và ngành Marketing nói chung. Với mong muốn bổ sung kiến thức nền tảng, mở rộng góc nhìn, tìm kiếm những phương pháp phù hợp nhằm ứng dụng và phát triển trong công việc.",
      "reason": "Chuỗi hội thảo giúp Brander/Marketer trẻ hệ thống hóa kiến thức, hiểu rõ hơn về mối liên hệ giữa Branding và Performance trong thời đại số, từ đó có thêm cơ sở để phát triển chuyên môn của bản thân.",
      "sourceCells": [
        "E3"
      ]
    },
    {
      "id": "audience-2",
      "title": "Nhân sự cấp cao (level M&C)",
      "needs": "Dành cho cấp quản lý và lãnh đạo đang phụ trách hoạch định chiến lược tổng thể, triển khai kế hoạch và điều hành đội ngũ. Mong muốn có tư duy chính xác và phù hợp hơn trong quá trình đưa ra định hướng, quản lý và đánh giá hiệu quả.",
      "reason": "Chuỗi hội thảo giúp nhân sự cấp C & M kết nối tư duy chiến lược với hoạt động thực tiễn, từ đó có thêm cơ sở để đưa ra những quyết định Marketing phù hợp với mục tiêu doanh nghiệp.",
      "sourceCells": [
        "E3"
      ]
    },
    {
      "id": "audience-3",
      "title": "Chủ doanh nghiệp (Founder/Owner)",
      "needs": "Dành cho những anh/chị trực tiếp đầu tư và chịu trách nhiệm về thương hiệu, doanh nghiệp, mong muốn hiểu rõ hơn các hoạt động Marketing đang được triển khai và giá trị thực tế mà chúng mang lại.",
      "reason": "Chuỗi hội thảo mang đến góc nhìn từ nhiều khía cạnh về cả thương hiệu lẫn hiệu quả kinh doanh trong doanh nghiệp, hỗ trợ Founder/Owner hiểu rõ hơn những gì doanh nghiệp đang mắc phải, đang làm tốt và phát triển những giá trị mà các hoạt động Marketing hướng đến.",
      "sourceCells": [
        "E3"
      ]
    }
  ],
  "sessions": [
    {
      "id": "01",
      "title": "Branding & Performance: Hiểu đúng & Tối ưu chuyển đổi",
      "dateISO": "2026-11-21",
      "startTime": "14:00",
      "endTime": "17:00",
      "timeZone": "Asia/Ho_Chi_Minh",
      "speakers": [
        "Ni Nguyễn",
        "Bảo Nhân"
      ],
      "guestNote": null,
      "mode": "Online qua Zoom",
      "sourceStatus": "past",
      "sourceCells": [
        "E4",
        "D2",
        "E5"
      ]
    },
    {
      "id": "02",
      "title": "Branding Foundation: Phía sau một thương hiệu được lựa chọn",
      "dateISO": "2026-12-12",
      "startTime": "14:00",
      "endTime": "17:00",
      "timeZone": "Asia/Ho_Chi_Minh",
      "speakers": [
        "Ni Nguyễn"
      ],
      "guestNote": null,
      "mode": "Online qua Zoom",
      "sourceStatus": "upcoming",
      "sourceCells": [
        "E4",
        "D2",
        "F4"
      ]
    },
    {
      "id": "03",
      "title": "Performance Foundation: Phía sau mỗi quyết định tăng trưởng",
      "dateISO": "2026-12-19",
      "startTime": "14:00",
      "endTime": "17:00",
      "timeZone": "Asia/Ho_Chi_Minh",
      "speakers": [
        "Bảo Nhân"
      ],
      "guestNote": null,
      "mode": "Online qua Zoom",
      "sourceStatus": "upcoming",
      "sourceCells": [
        "E4",
        "D2",
        "F4"
      ]
    },
    {
      "id": "04",
      "title": "Branding & Performance: Chơi game kinh doanh, chiến thuật hay may rủi",
      "dateISO": "2026-12-26",
      "startTime": "13:00",
      "endTime": "16:00",
      "timeZone": "Asia/Ho_Chi_Minh",
      "speakers": [
        "Ni Nguyễn",
        "Bảo Nhân"
      ],
      "guestNote": null,
      "mode": "Online qua Zoom",
      "sourceStatus": "upcoming",
      "sourceCells": [
        "E4",
        "D2",
        "F4"
      ]
    },
    {
      "id": "05",
      "title": "Chủ đề sẽ được công bố sau",
      "dateISO": null,
      "startTime": null,
      "endTime": null,
      "timeZone": "Asia/Ho_Chi_Minh",
      "speakers": [
        "Ni Nguyễn",
        "Bảo Nhân"
      ],
      "guestNote": "2 khách mời là chủ doanh nghiệp SME và Corporate",
      "mode": "Offline",
      "sourceStatus": "tba",
      "sourceCells": [
        "E4",
        "D2",
        "F4",
        "C6"
      ]
    }
  ],
  "recap": {
    "sessionId": "01",
    "paragraphs": [
      "Ở buổi talkshow đầu tiên hai speaker tập trung vào việc làm rõ định nghĩa, vai trò, và cơ chế hỗ trợ lẫn nhau giữa Branding và Performance trong hoạt động Marketing của doanh nghiệp.",
      "Thông qua những chia sẻ và trao đổi từ diễn giả, đưa ra những case study thực tế, người tham gia đã có cơ hội nhìn nhận rõ hơn cách hai lĩnh vực này bổ trợ nhau, thay vì đánh giá Branding và Performance là những hoạt động riêng lẻ."
    ],
    "image": {
      "label": "Ảnh recap buổi 01",
      "ratio": "16:9",
      "src": "/images/talkshow/session-01-recap.png",
      "alt": "Ảnh chụp màn hình buổi Talkshow 01 trên Zoom với diễn giả và người tham dự.",
      "width": 1512,
      "height": 850,
      "sourceCells": [
        "D5"
      ]
    },
    "sourceCells": [
      "E5"
    ]
  },
  "benefits": [
    {
      "id": "learning-materials",
      "title": "Tài liệu học tập",
      "paragraphs": [
        "Được cung cấp slide bài giảng độc quyền từ chương trình, giúp hệ thống hoá lại những kiến thức và nội dung chuyên môn được các speaker chia sẻ trong từng buổi.",
        "Được cung cấp bản record để có thể xem lại nội dung, tham khảo những phần chia sẻ chuyên môn Q&A và củng cố kiến thức sau buổi Talkshow."
      ],
      "sourceCells": [
        "E6"
      ]
    },
    {
      "id": "fifth-session",
      "title": "Buổi Talkshow thứ 5",
      "paragraphs": [
        "Tặng buổi Talkshow thứ 5 khi mua đủ ba buổi hoặc mua theo gói."
      ],
      "sourceCells": [
        "E6"
      ]
    }
  ],
  "pricing": {
    "introduction": "Tùy theo nhu cầu tìm hiểu và kế hoạch tham gia, các bạn có thể lựa chọn đăng ký từng buổi, combo buổi 2-3-4 hoặc đăng ký theo nhóm để nhận ưu đãi hấp dẫn.",
    "options": [
      {
        "id": "single",
        "title": "Theo buổi lẻ",
        "amount": 299000,
        "currency": "VND",
        "unit": "buổi",
        "priceLabel": "299.000 VNĐ / buổi",
        "description": "Phù hợp với người muốn tập trung tìm hiểu một chủ đề cụ thể hoặc lựa chọn những buổi Talkshow phù hợp với nhu cầu chuyên môn hiện tại.",
        "sourceCells": [
          "E7"
        ]
      },
      {
        "id": "series",
        "title": "Combo buổi 2-3-4",
        "originalAmount": 897000,
        "amount": 849000,
        "currency": "VND",
        "unit": "3 buổi",
        "priceLabel": "849.000 VNĐ / 3 buổi",
        "sessionIds": [
          "02",
          "03",
          "04"
        ],
        "description": "Lựa chọn dành cho người muốn theo dõi trọn vẹn hành trình chuỗi hội thảo, tiếp cận các kiến thức nền tảng và mở rộng góc nhìn xuyên suốt về Branding & Performance.",
        "sourceCells": [
          "E7"
        ]
      },
      {
        "id": "group",
        "title": "Theo nhóm",
        "amount": null,
        "currency": "VND",
        "unit": null,
        "priceLabel": "Ưu đãi theo nhóm",
        "description": "Đăng ký cùng đồng nghiệp, bạn bè hoặc những người có chung mối quan tâm đến Branding và Marketing để nhận chính sách ưu đãi theo số lượng thành viên.",
        "tiers": [
          {
            "label": "Nhóm 2 người",
            "exactPeople": 2,
            "minPeople": null,
            "discountPercent": 5
          },
          {
            "label": "Nhóm 3 người",
            "exactPeople": 3,
            "minPeople": null,
            "discountPercent": 15
          },
          {
            "label": "Nhóm từ 5 người",
            "exactPeople": null,
            "minPeople": 5,
            "discountPercent": 20
          }
        ],
        "sourceCells": [
          "E7"
        ]
      }
    ],
    "sourceCells": [
      "E7"
    ]
  },
  "faq": [
    {
      "id": "record-and-slides",
      "question": "Bê ơi, làm thế nào để có thể nhận được slide bài giảng và bản Record của buổi Talkshow đã hoàn thành rùi ạ?",
      "answer": "Bản record và slide bài giảng là quyền lợi của người tham gia. Ban tổ chức sẽ gửi đầy đủ qua email và nhóm Zalo của chương trình. Bạn có thể thoải mái lắng nghe, thảo luận cùng diễn giả và xem lại tài liệu sau buổi Talkshow.",
      "sourceCells": [
        "E8",
        "C8"
      ]
    }
  ]
};

export default talkshowContent;
